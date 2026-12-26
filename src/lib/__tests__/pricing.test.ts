import { describe, expect, it, vi } from "vitest";

// Mock the DB module so importing query helpers never touches DATABASE_URL.
vi.mock("@/lib/db/index", () => ({
  db: {},
}));

import { applyCoupon, applyDeal, paisaToRs, rsToPaisa } from "@/lib/db/queries";
import { calculateOrderPricing, type PricingProduct } from "@/lib/pricing";
import type { coupons, deals } from "@/lib/db/schema";
import { discountPercent, formatPrice } from "@/lib/utils";

type Deal = typeof deals.$inferSelect;
type Coupon = typeof coupons.$inferSelect;

function makeDeal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: "deal-1",
    name: "Test Deal",
    type: "percentage",
    scope: "all",
    value: 10,
    buyQuantity: null,
    getQuantity: null,
    minOrderInPaisa: 0,
    categoryId: null,
    productIds: [],
    startsAt: new Date("2026-01-01T00:00:00Z"),
    endsAt: null,
    isActive: true,
    proOnly: false,
    revenueGenerated: 0,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "coupon-1",
    code: "SAVE10",
    type: "percentage",
    value: 10,
    minOrderInPaisa: 0,
    usageLimit: null,
    usedCount: 0,
    perCustomerLimit: 1,
    expiresAt: null,
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

describe("price helpers", () => {
  it("converts between rupees and paisa", () => {
    expect(rsToPaisa(7800)).toBe(780000);
    expect(rsToPaisa(19.99)).toBe(1999);
    expect(paisaToRs(780000)).toBe("7,800");
    expect(paisaToRs(0)).toBe("0");
  });

  it("formats paisa as Rs. price string", () => {
    expect(formatPrice(780000)).toBe("Rs. 7,800");
    expect(formatPrice(500)).toBe("Rs. 5");
  });

  it("calculates discount percentage", () => {
    expect(discountPercent(10000, 7500)).toBe(25);
    expect(discountPercent(10000, 10000)).toBe(0);
    expect(discountPercent(10000, 12000)).toBe(0);
    expect(discountPercent(0, 500)).toBe(0);
  });
});

describe("applyDeal", () => {
  it("applies a percentage deal and rounds to nearest paisa", () => {
    const deal = makeDeal({ type: "percentage", value: 15 });
    expect(applyDeal(10000, deal)).toBe(8500);
    expect(applyDeal(999, deal)).toBe(849);
  });

  it("applies a fixed deal and clamps at 0", () => {
    const deal = makeDeal({ type: "fixed", value: 5000 });
    expect(applyDeal(12000, deal)).toBe(7000);
    expect(applyDeal(3000, deal)).toBe(0);
  });

  it("applies a bundle deal as percentage off", () => {
    const deal = makeDeal({ type: "bundle", scope: "combo", value: 15 });
    expect(applyDeal(10000, deal)).toBe(8500);
  });

  it("returns original price for non-price deal types", () => {
    const deal = makeDeal({ type: "buy_x_get_y", value: 0 });
    expect(applyDeal(10000, deal)).toBe(10000);
  });
});

describe("applyCoupon", () => {
  it("calculates discount for percentage and first_order coupons", () => {
    expect(applyCoupon(50000, makeCoupon({ type: "percentage", value: 20 }))).toBe(10000);
    expect(applyCoupon(50000, makeCoupon({ type: "first_order", value: 15 }))).toBe(7500);
  });

  it("caps fixed coupon discount at the subtotal", () => {
    const coupon = makeCoupon({ type: "fixed", value: 15000 });
    expect(applyCoupon(50000, coupon)).toBe(15000);
    expect(applyCoupon(10000, coupon)).toBe(10000);
  });

  it("returns 0 for free_shipping and other non-subtotal coupon types", () => {
    expect(applyCoupon(50000, makeCoupon({ type: "free_shipping", value: 5000 }))).toBe(0);
    expect(applyCoupon(50000, makeCoupon({ type: "pro_only", value: 20 }))).toBe(0);
  });
});

function makePricingProduct(id: string, priceInPaisa: number): PricingProduct {
  return {
    id,
    categoryId: "cat-1",
    name: `Product ${id}`,
    slug: `product-${id}`,
    description: null,
    shortDescription: null,
    priceInPaisa,
    compareAtPriceInPaisa: null,
    sku: null,
    stock: 10,
    trackStock: false,
    lowStockThreshold: 5,
    popupPriority: 5,
    weightGrams: 200,
    images: [],
    variants: [],
    isFeatured: false,
    isActive: true,
    totalSales: 0,
    totalViews: 0,
    averageRating: "0",
    reviewCount: 0,
    metaTitle: null,
    metaDescription: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
  };
}

describe("calculateOrderPricing deals (bundle/combo & buy_x_get_y)", () => {
  it("applies combo/bundle deal only when all bundled products are in the cart", () => {
    const p1 = makePricingProduct("p-1", 10000);
    const p2 = makePricingProduct("p-2", 20000);
    const productsById = new Map([
      [p1.id, p1],
      [p2.id, p2],
    ]);
    const bundleDeal = makeDeal({
      type: "bundle",
      scope: "combo",
      value: 20,
      productIds: ["p-1", "p-2"],
    });

    // Only 1 product in cart -> no bundle discount
    const single = calculateOrderPricing({
      items: [{ productId: "p-1", quantity: 1, selectedVariants: {} }],
      productsById,
      activeDeals: [bundleDeal],
    });
    expect(single.ok).toBe(true);
    if (single.ok) expect(single.subtotalInPaisa).toBe(10000);

    // Both products in cart -> 20% bundle discount applied to both
    const bundled = calculateOrderPricing({
      items: [
        { productId: "p-1", quantity: 1, selectedVariants: {} },
        { productId: "p-2", quantity: 1, selectedVariants: {} },
      ],
      productsById,
      activeDeals: [bundleDeal],
    });
    expect(bundled.ok).toBe(true);
    if (bundled.ok) expect(bundled.subtotalInPaisa).toBe(24000);
  });

  it("applies buy_x_get_y deal accurately for qualifying quantities", () => {
    const p1 = makePricingProduct("p-1", 30000);
    const productsById = new Map([[p1.id, p1]]);
    const bxgyDeal = makeDeal({
      type: "buy_x_get_y",
      scope: "products",
      value: 100,
      buyQuantity: 2,
      getQuantity: 1,
      productIds: ["p-1"],
    });

    const res = calculateOrderPricing({
      items: [{ productId: "p-1", quantity: 3, selectedVariants: {} }],
      productsById,
      activeDeals: [bxgyDeal],
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      // Buy 2 Get 1 Free -> 3 * 30000 becomes 2 * 30000 = 60000
      expect(res.subtotalInPaisa).toBe(60000);
    }
  });
});
