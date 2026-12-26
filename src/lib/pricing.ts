import { applyCoupon, applyDeal, paisaToRs } from "@/lib/db/queries";
import type { coupons, deals, orderItems, products } from "@/lib/db/schema";

export type PricingProduct = Omit<typeof products.$inferSelect, "costPriceInPaisa">;
export type PricingDeal = typeof deals.$inferSelect;
export type PricingCoupon = typeof coupons.$inferSelect;

export interface PricingInputItem {
  productId: string;
  quantity: number;
  selectedVariants: Record<string, string>;
}

export interface PricedLineItem {
  productId: string;
  productSnapshot: typeof orderItems.$inferInsert["productSnapshot"];
  quantity: number;
  unitPriceInPaisa: number;
}

export interface CalculateOrderPricingInput {
  items: PricingInputItem[];
  productsById: Map<string, PricingProduct>;
  activeDeals: PricingDeal[];
  coupon?: PricingCoupon | null;
  couponUsageCountByUser?: number;
  userId?: string | null;
  userIsPro?: boolean;
  userCoins?: number;
  useCoins?: boolean;
  deliveryFeeRs?: number;
  freeShippingThresholdRs?: number;
  now?: Date;
}

export type CalculateOrderPricingResult =
  | {
      ok: true;
      lineItems: PricedLineItem[];
      subtotalInPaisa: number;
      shippingFeeInPaisa: number;
      couponDiscountInPaisa: number;
      coinDiscountInPaisa: number;
      discountInPaisa: number;
      totalInPaisa: number;
      coinsUsed: number;
      couponId?: string;
      couponCode?: string;
    }
  | {
      ok: false;
      error: string;
    };

export const COIN_VALUE_PAISA = 50; // 1 Coin = Rs. 0.50
export const MAX_COIN_SUBTOTAL_RATIO = 0.2; // Max 20% of order subtotal can be paid with coins

function findBestDealForProduct(
  productId: string,
  categoryId: string | null,
  activeDeals: PricingDeal[],
  userIsPro = false,
  cartProductIds: Set<string> = new Set(),
  cartBaseSubtotalPaisa = 0
): PricingDeal | null {
  const eligible = activeDeals.filter((d) => {
    if (d.proOnly && !userIsPro) return false;
    if (d.minOrderInPaisa > 0 && cartBaseSubtotalPaisa < d.minOrderInPaisa) return false;
    const targetIds = (d.productIds as string[] | null) ?? [];
    if ((d.scope === "combo" || d.type === "bundle") && targetIds.length >= 2) {
      if (!targetIds.every((id) => cartProductIds.has(id))) return false;
    }
    return true;
  });

  const productDeal = eligible.find(
    (d) =>
      (d.scope === "products" || d.scope === "combo") &&
      (d.productIds as string[] | null)?.includes(productId)
  );
  if (productDeal) return productDeal;

  if (categoryId) {
    const catDeal = eligible.find(
      (d) => d.scope === "category" && d.categoryId === categoryId
    );
    if (catDeal) return catDeal;
  }

  return eligible.find((d) => d.scope === "all") ?? null;
}

/**
 * Single server-side pricing calculation for checkout:
 * - Rejects missing, deleted, or inactive products
 * - Validates aggregate product stock and per-variant stock
 * - Applies variant priceModifiers and best active deal
 * - Enforces coupon eligibility rules and caps coin discounts
 */
export function calculateOrderPricing({
  items,
  productsById,
  activeDeals,
  coupon,
  couponUsageCountByUser = 0,
  userId = null,
  userIsPro = false,
  userCoins = 0,
  useCoins = false,
  deliveryFeeRs = 0,
  freeShippingThresholdRs = 0,
  now = new Date(),
}: CalculateOrderPricingInput): CalculateOrderPricingResult {
  if (!items.length) {
    return { ok: false, error: "Order must contain at least one item" };
  }

  // Track aggregate quantity per productId in case multiple variants of the same product are ordered
  const totalQtyByProduct = new Map<string, number>();
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return { ok: false, error: "Invalid item quantity" };
    }
    totalQtyByProduct.set(
      item.productId,
      (totalQtyByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }

  const cartProductIds = new Set(items.map((i) => i.productId));
  const cartBaseSubtotalPaisa = items.reduce((sum, item) => {
    const p = productsById.get(item.productId);
    return sum + (p ? p.priceInPaisa * item.quantity : 0);
  }, 0);

  const lineItems: PricedLineItem[] = [];
  let hasFreeShippingDeal = false;

  for (const item of items) {
    const product = productsById.get(item.productId);
    if (!product || !product.isActive || product.deletedAt !== null) {
      return { ok: false, error: `Product unavailable: ${item.productId}` };
    }

    const aggregateQty = totalQtyByProduct.get(item.productId) ?? item.quantity;
    if (product.trackStock !== false && product.stock < aggregateQty) {
      return { ok: false, error: `Insufficient stock for ${product.name}` };
    }

    // Validate selected variants, compute priceModifier, and check variant stock
    let variantModifierPaisa = 0;
    const productVariants = (product.variants ?? []) as Array<{
      type: string;
      options: Array<{ label: string; priceModifier: number; stock: number }>;
    }>;

    for (const [variantType, selectedLabel] of Object.entries(item.selectedVariants ?? {})) {
      const group = productVariants.find((v) => v.type === variantType);
      if (!group) {
        return {
          ok: false,
          error: `Invalid variant "${variantType}" for ${product.name}`,
        };
      }
      const option = group.options.find((o) => o.label === selectedLabel);
      if (!option) {
        return {
          ok: false,
          error: `Invalid option "${selectedLabel}" for ${product.name}`,
        };
      }
      if (product.trackStock !== false && typeof option.stock === "number" && option.stock < item.quantity) {
        return {
          ok: false,
          error: `Insufficient stock for ${product.name} (${selectedLabel})`,
        };
      }
      variantModifierPaisa += Number(option.priceModifier ?? 0);
    }

    const basePlusVariantPaisa = Math.max(0, product.priceInPaisa + variantModifierPaisa);
    const deal = findBestDealForProduct(
      product.id,
      product.categoryId,
      activeDeals,
      userIsPro,
      cartProductIds,
      cartBaseSubtotalPaisa
    );
    if (deal?.type === "free_shipping" && basePlusVariantPaisa * item.quantity >= deal.minOrderInPaisa) {
      hasFreeShippingDeal = true;
    }

    let unitPriceInPaisa = basePlusVariantPaisa;
    if (deal) {
      if (deal.type === "buy_x_get_y") {
        const buyQty = Math.max(1, deal.buyQuantity ?? 2);
        const getQty = Math.max(1, deal.getQuantity ?? 1);
        const groupSize = buyQty + getQty;
        const freeUnits = Math.floor(item.quantity / groupSize) * getQty;
        if (freeUnits > 0) {
          const discountPct = Math.min(100, Math.max(0, deal.value || 100));
          const discountedLineTotal = Math.round(
            (item.quantity - freeUnits * (discountPct / 100)) * basePlusVariantPaisa
          );
          unitPriceInPaisa = Math.max(0, Math.round(discountedLineTotal / item.quantity));
        }
      } else {
        unitPriceInPaisa = Math.max(0, applyDeal(basePlusVariantPaisa, deal));
      }
    }

    const images = (product.images ?? []) as Array<{ url: string; isCover: boolean }>;
    const coverImage = images.find((img) => img.isCover)?.url ?? images[0]?.url ?? "";

    lineItems.push({
      productId: product.id,
      productSnapshot: {
        name: product.name,
        sku: product.sku,
        imageUrl: coverImage,
        selectedVariants: item.selectedVariants ?? {},
      },
      quantity: item.quantity,
      unitPriceInPaisa,
    });
  }

  const subtotalInPaisa = lineItems.reduce(
    (sum, line) => sum + line.unitPriceInPaisa * line.quantity,
    0
  );

  // Coupon validation & discount
  let couponDiscountInPaisa = 0;
  let couponId: string | undefined;
  let couponCode: string | undefined;

  if (coupon) {
    if (!coupon.isActive || coupon.deletedAt !== null) {
      return { ok: false, error: "Invalid coupon code" };
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      return { ok: false, error: "This coupon has expired" };
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return { ok: false, error: "Coupon usage limit reached" };
    }
    if (subtotalInPaisa < coupon.minOrderInPaisa) {
      return {
        ok: false,
        error: `Minimum order Rs. ${paisaToRs(coupon.minOrderInPaisa)} required`,
      };
    }
    if (coupon.type === "pro_only" && (!userId || !userIsPro)) {
      return { ok: false, error: "This coupon is for Pro members only" };
    }
    if (userId && couponUsageCountByUser >= coupon.perCustomerLimit) {
      return { ok: false, error: "You have already used this coupon" };
    }

    couponDiscountInPaisa = Math.min(
      subtotalInPaisa,
      Math.max(0, applyCoupon(subtotalInPaisa, coupon))
    );
    couponId = coupon.id;
    couponCode = coupon.code;
  }

  // Coin discount (1 coin = Rs. 0.50 = 50 paisa, capped at 20% of subtotal so margins stay safe)
  let coinsUsed = 0;
  let coinDiscountInPaisa = 0;
  if (userId && useCoins && userCoins > 0) {
    const remainingPaisa = Math.max(0, subtotalInPaisa - couponDiscountInPaisa);
    const subtotalCapPaisa = Math.floor(subtotalInPaisa * MAX_COIN_SUBTOTAL_RATIO);
    const allowedCoinPaisa = Math.min(remainingPaisa, subtotalCapPaisa);
    const maxCoinsCanUse = Math.floor(allowedCoinPaisa / COIN_VALUE_PAISA);
    coinsUsed = Math.min(userCoins, maxCoinsCanUse);
    coinDiscountInPaisa = coinsUsed * COIN_VALUE_PAISA;
  }

  // Delivery fee (0 for Pro members, free_shipping deal/coupon, or when threshold is met)
  const thresholdPaisa = freeShippingThresholdRs > 0 ? freeShippingThresholdRs * 100 : 0;
  const qualifiesFreeShipping =
    userIsPro ||
    hasFreeShippingDeal ||
    coupon?.type === "free_shipping" ||
    (thresholdPaisa > 0 && subtotalInPaisa >= thresholdPaisa);
  const shippingFeeInPaisa = qualifiesFreeShipping
    ? 0
    : Math.max(0, Math.round(deliveryFeeRs * 100));

  const discountInPaisa = couponDiscountInPaisa + coinDiscountInPaisa;
  const totalInPaisa = Math.max(0, subtotalInPaisa + shippingFeeInPaisa - discountInPaisa);

  return {
    ok: true,
    lineItems,
    subtotalInPaisa,
    shippingFeeInPaisa,
    couponDiscountInPaisa,
    coinDiscountInPaisa,
    discountInPaisa,
    totalInPaisa,
    coinsUsed,
    couponId,
    couponCode,
  };
}
