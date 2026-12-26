/**
 * Database query functions
 * All queries are typed via Drizzle inference.
 * Denormalized counters (totalSales, totalViews, reviewCount, averageRating)
 * are updated here so we never run expensive COUNT() on hot paths.
 */

import { cache } from "react";
import { db } from "./index";
import { paisaToRs, rsToPaisa } from "@/lib/utils";
import { zeroFillDailySeries } from "@/lib/reports";
import {
  products,
  categories,
  orders,
  orderItems,
  reviews,
  analyticsEvents,
  deals,
  coupons,
  couponUsage,
  brandSettings,
  wishlists,
  coinTransactions,
  users,
  relatedProducts,
  blogPosts,
  membershipRequests,
  contactMessages,
} from "./schema";
import {
  eq,
  and,
  desc,
  asc,
  like,
  ilike,
  or,
  ne,
  inArray,
  isNull,
  isNotNull,
  gte,
  lte,
  sql,
} from "drizzle-orm";

// ─── HELPERS ──────────────────────────────────────────────────────────────────

export { paisaToRs, rsToPaisa };

/** Generate sequential order number from PostgreSQL sequence */
export async function generateOrderNumber(
  executor: Pick<typeof db, "execute"> = db
): Promise<string> {
  const result = await executor.execute(sql`SELECT nextval('order_number_seq')::int AS n`);
  const row = (result as unknown as { rows?: Array<{ n: number }> }).rows?.[0];
  const n = Number(row?.n ?? 1);
  return `ORD-${String(n).padStart(4, "0")}`;
}

// ─── BRAND SETTINGS ───────────────────────────────────────────────────────────

export const getBrandSettings = cache(async () => {
  const rows = await db.select().from(brandSettings).limit(1);
  if (rows.length === 0) {
    // Auto-create default row
    const inserted = await db
      .insert(brandSettings)
      .values({ id: 1 })
      .returning();
    return inserted[0];
  }
  return rows[0];
});

export async function updateBrandSettings(
  data: Partial<typeof brandSettings.$inferInsert>
) {
  return db
    .insert(brandSettings)
    .values({ id: 1, ...data })
    .onConflictDoUpdate({
      target: brandSettings.id,
      set: { ...data, updatedAt: new Date() },
    })
    .returning();
}

// ─── CATEGORIES ───────────────────────────────────────────────────────────────

export async function getActiveCategories() {
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.isActive, true), isNull(categories.deletedAt)))
    .orderBy(asc(categories.sortOrder));
}

export async function getCategory(idOrSlug: string) {
  const rows = await db
    .select()
    .from(categories)
    .where(
      and(
        or(eq(categories.id, idOrSlug), eq(categories.slug, idOrSlug)),
        isNull(categories.deletedAt)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function getCategoryBySlug(slug: string) {
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isActive, true), isNull(categories.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsertCategory(
  data: typeof categories.$inferInsert & { id?: string }
) {
  if (data.id) {
    return db
      .update(categories)
      .set(data)
      .where(eq(categories.id, data.id))
      .returning();
  }
  return db.insert(categories).values(data).returning();
}

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────

// Public product projection — omits costPriceInPaisa (private margin data)
const publicProductColumns = {
  id: products.id,
  categoryId: products.categoryId,
  name: products.name,
  slug: products.slug,
  description: products.description,
  shortDescription: products.shortDescription,
  priceInPaisa: products.priceInPaisa,
  compareAtPriceInPaisa: products.compareAtPriceInPaisa,
  sku: products.sku,
  stock: products.stock,
  trackStock: products.trackStock,
  lowStockThreshold: products.lowStockThreshold,
  popupPriority: products.popupPriority,
  weightGrams: products.weightGrams,
  images: products.images,
  variants: products.variants,
  isFeatured: products.isFeatured,
  isActive: products.isActive,
  totalSales: products.totalSales,
  totalViews: products.totalViews,
  averageRating: products.averageRating,
  reviewCount: products.reviewCount,
  metaTitle: products.metaTitle,
  metaDescription: products.metaDescription,
  createdAt: products.createdAt,
  updatedAt: products.updatedAt,
  deletedAt: products.deletedAt,
};

export async function getProductBySlug(slug: string) {
  const rows = await db
    .select(publicProductColumns)
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true), isNull(products.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProductById(id: string) {
  const rows = await db
    .select(publicProductColumns)
    .from(products)
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProducts({
  categoryId,
  featured,
  limit = 20,
  offset = 0,
  search,
  minPaisa,
  maxPaisa,
  sortBy = "createdAt",
}: {
  categoryId?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
  search?: string;
  minPaisa?: number;
  maxPaisa?: number;
  sortBy?: "createdAt" | "price_asc" | "price_desc" | "sales" | "rating";
} = {}) {
  const conditions = [eq(products.isActive, true), isNull(products.deletedAt)];
  if (categoryId) conditions.push(eq(products.categoryId, categoryId));
  if (featured !== undefined) conditions.push(eq(products.isFeatured, featured));
  if (search) conditions.push(ilike(products.name, `%${search}%`));
  if (minPaisa !== undefined)
    conditions.push(gte(products.priceInPaisa, minPaisa));
  if (maxPaisa !== undefined)
    conditions.push(lte(products.priceInPaisa, maxPaisa));

  const orderMap = {
    createdAt: desc(products.createdAt),
    price_asc: asc(products.priceInPaisa),
    price_desc: desc(products.priceInPaisa),
    sales: desc(products.totalSales),
    rating: desc(products.averageRating),
  };

  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safeOffset = Math.max(0, offset);

  return db
    .select(publicProductColumns)
    .from(products)
    .where(and(...conditions))
    .orderBy(orderMap[sortBy])
    .limit(safeLimit)
    .offset(safeOffset);
}

export async function getAdminProducts(limit = 50, offset = 0) {
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safeOffset = Math.max(0, offset);

  return db
    .select()
    .from(products)
    .where(isNull(products.deletedAt))
    .orderBy(desc(products.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);
}

export async function getTrendingProducts(limit = 8) {
  const safeLimit = Math.min(Math.max(1, limit), 50);
  // Most viewed in last 7 days — join analytics for recency weighting
  return db
    .select(publicProductColumns)
    .from(products)
    .where(and(eq(products.isActive, true), isNull(products.deletedAt)))
    .orderBy(desc(products.totalViews), desc(products.totalSales))
    .limit(safeLimit);
}

export async function getRelatedProducts(productId: string) {
  const rows = await db
    .select({ relatedProductId: relatedProducts.relatedProductId, type: relatedProducts.relationshipType })
    .from(relatedProducts)
    .where(eq(relatedProducts.productId, productId))
    .orderBy(asc(relatedProducts.sortOrder));

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.relatedProductId);
  return db
    .select(publicProductColumns)
    .from(products)
    .where(
      and(
        inArray(products.id, ids),
        eq(products.isActive, true),
        isNull(products.deletedAt)
      )
    );
}

export async function upsertProduct(
  data: typeof products.$inferInsert & { id?: string }
) {
  if (data.id) {
    return db
      .update(products)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(products.id, data.id))
      .returning();
  }
  return db.insert(products).values(data).returning();
}

export async function deleteProduct(id: string) {
  // Also remove from all wishlists when product is soft-deleted
  await db.delete(wishlists).where(eq(wishlists.productId, id));
  
  return db
    .update(products)
    .set({ deletedAt: new Date(), isActive: false })
    .where(eq(products.id, id))
    .returning();
}

export async function incrementProductViews(productId: string) {
  return db
    .update(products)
    .set({ totalViews: sql`${products.totalViews} + 1` })
    .where(eq(products.id, productId));
}

export async function updateProductRating(productId: string) {
  const result = await db
    .select({
      avg: sql<number>`avg(${reviews.rating})::numeric(3,2)`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(
      and(eq(reviews.productId, productId), eq(reviews.isApproved, true))
    );

  const { avg, count } = result[0] ?? { avg: 0, count: 0 };
  await db
    .update(products)
    .set({ averageRating: String(avg ?? 0), reviewCount: count })
    .where(eq(products.id, productId));
}

// ─── DEALS ────────────────────────────────────────────────────────────────────

export async function getActiveDeals() {
  const now = new Date();
  return db
    .select()
    .from(deals)
    .where(
      and(
        eq(deals.isActive, true),
        isNull(deals.deletedAt),
        or(isNull(deals.startsAt), lte(deals.startsAt, now)),
        or(isNull(deals.endsAt), gte(deals.endsAt, now))
      )
    )
    .orderBy(desc(deals.startsAt));
}

export async function getDealForProduct(
  productId: string,
  categoryId: string | null,
  includeProOnly = false
): Promise<typeof deals.$inferSelect | null> {
  const activeSql = and(
    eq(deals.isActive, true),
    isNull(deals.deletedAt),
    lte(deals.startsAt, new Date()),
    sql`(${deals.endsAt} IS NULL OR ${deals.endsAt} > NOW())`
  );

  // Priority: product-specific > category > all
  const rows = await db
    .select()
    .from(deals)
    .where(activeSql)
    .orderBy(desc(deals.startsAt));

  const allDeals = includeProOnly ? rows : rows.filter((d) => !d.proOnly);

  // Check product-specific or combo-targeted deal
  const productDeal = allDeals.find(
    (d) =>
      (d.scope === "products" || d.scope === "combo") &&
      (d.productIds as string[] | null)?.includes(productId)
  );
  if (productDeal) return productDeal;

  // Check category
  if (categoryId) {
    const catDeal = allDeals.find(
      (d) => d.scope === "category" && d.categoryId === categoryId
    );
    if (catDeal) return catDeal;
  }

  // Check all-products deal
  return allDeals.find((d) => d.scope === "all") ?? null;
}

/** Apply a deal to a unit price. Returns discounted price in paisa. */
export function applyDeal(
  priceInPaisa: number,
  deal: typeof deals.$inferSelect
): number {
  if (deal.type === "percentage" || deal.type === "bundle") {
    const pct = Math.min(100, Math.max(0, deal.value));
    return Math.round(priceInPaisa * (1 - pct / 100));
  }
  if (deal.type === "fixed") {
    return Math.max(0, priceInPaisa - Math.max(0, deal.value));
  }
  return priceInPaisa;
}

// ─── COUPONS ──────────────────────────────────────────────────────────────────

export async function validateCoupon(
  code: string,
  userId: string | null,
  orderTotalPaisa: number
): Promise<{
  valid: boolean;
  coupon?: typeof coupons.$inferSelect;
  error?: string;
}> {
  const codeUpper = code.toUpperCase();
  const rows = await db
    .select()
    .from(coupons)
    .where(
      and(
        eq(coupons.code, codeUpper),
        eq(coupons.isActive, true),
        isNull(coupons.deletedAt)
      )
    )
    .limit(1);

  if (!rows.length) return { valid: false, error: "Invalid coupon code" };

  const coupon = rows[0];

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { valid: false, error: "This coupon has expired" };
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: "Coupon usage limit reached" };
  }

  if (orderTotalPaisa < coupon.minOrderInPaisa) {
    return {
      valid: false,
      error: `Minimum order Rs. ${paisaToRs(coupon.minOrderInPaisa)} required`,
    };
  }

  if (coupon.type === "pro_only" && !userId) {
    return { valid: false, error: "This coupon is for Pro members only" };
  }

  // Check per-customer usage
  if (userId) {
    const usageRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(couponUsage)
      .where(
        and(eq(couponUsage.couponId, coupon.id), eq(couponUsage.userId, userId))
      );
    const used = usageRows[0]?.count ?? 0;
    if (used >= coupon.perCustomerLimit) {
      return { valid: false, error: "You have already used this coupon" };
    }
  }

  return { valid: true, coupon };
}

export function applyCoupon(
  subtotalPaisa: number,
  coupon: typeof coupons.$inferSelect
): number {
  if (coupon.type === "percentage" || coupon.type === "first_order") {
    return Math.round(subtotalPaisa * (coupon.value / 100));
  }
  if (coupon.type === "fixed") {
    return Math.min(subtotalPaisa, coupon.value);
  }
  if (coupon.type === "free_shipping") {
    return 0; // shipping discount handled separately
  }
  return 0;
}

// ─── ORDERS ───────────────────────────────────────────────────────────────────

export async function createOrder(data: {
  userId: string | null;
  shippingAddress: typeof orders.$inferInsert["shippingAddress"];
  items: Array<{
    productId: string;
    productSnapshot: typeof orderItems.$inferInsert["productSnapshot"];
    quantity: number;
    unitPriceInPaisa: number;
  }>;
  subtotalInPaisa: number;
  shippingFeeInPaisa?: number;
  discountInPaisa: number;
  totalInPaisa: number;
  paymentMethod: typeof orders.$inferInsert["paymentMethod"];
  paymentReceiptUrl?: string;
  paymentReceiptPublicId?: string;
  source?: typeof orders.$inferInsert["source"];
  couponId?: string;
  couponCode?: string;
  coinsUsed?: number;
  notes?: string;
}) {
  return db.transaction(async (tx) => {
    const orderNumber = await generateOrderNumber(tx);

    // Atomically decrement stock when trackStock is true; always increment totalSales
    for (const item of data.items) {
      const updated = await tx
        .update(products)
        .set({
          stock: sql`CASE WHEN ${products.trackStock} THEN ${products.stock} - ${item.quantity} ELSE ${products.stock} END`,
          totalSales: sql`${products.totalSales} + ${item.quantity}`,
        })
        .where(
          and(
            eq(products.id, item.productId),
            eq(products.isActive, true),
            isNull(products.deletedAt),
            or(eq(products.trackStock, false), gte(products.stock, item.quantity))
          )
        )
        .returning({ id: products.id });

      if (!updated.length) {
        throw new Error(`Insufficient stock for ${item.productSnapshot?.name ?? item.productId}`);
      }
    }

    const [order] = await tx
      .insert(orders)
      .values({
        orderNumber,
        userId: data.userId,
        shippingAddress: data.shippingAddress,
        subtotalInPaisa: data.subtotalInPaisa,
        shippingFeeInPaisa: data.shippingFeeInPaisa ?? 0,
        discountInPaisa: data.discountInPaisa,
        totalInPaisa: data.totalInPaisa,
        paymentMethod: data.paymentMethod,
        paymentReceiptUrl: data.paymentReceiptUrl,
        paymentReceiptPublicId: data.paymentReceiptPublicId,
        source: data.source ?? "website",
        couponId: data.couponId,
        couponCode: data.couponCode,
        notes: data.notes,
      })
      .returning();

    // Insert line items
    await tx.insert(orderItems).values(
      data.items.map((item) => ({
        orderId: order.id,
        productId: item.productId,
        productSnapshot: item.productSnapshot,
        quantity: item.quantity,
        unitPriceInPaisa: item.unitPriceInPaisa,
        totalInPaisa: item.quantity * item.unitPriceInPaisa,
      }))
    );

    // Deduct spent coins atomically
    if (data.coinsUsed && data.coinsUsed > 0 && data.userId) {
      const debited = await tx
        .update(users)
        .set({ coins: sql`${users.coins} - ${data.coinsUsed}` })
        .where(and(eq(users.id, data.userId), gte(users.coins, data.coinsUsed)))
        .returning({ id: users.id });

      if (!debited.length) {
        throw new Error("Insufficient coin balance");
      }

      await tx.insert(coinTransactions).values({
        userId: data.userId,
        amount: -data.coinsUsed,
        reason: "spent_on_order",
        orderId: order.id,
      });
    }

    // Mark coupon as used
    if (data.couponId) {
      const updatedCoupon = await tx
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(
          and(
            eq(coupons.id, data.couponId),
            or(isNull(coupons.usageLimit), sql`${coupons.usedCount} < ${coupons.usageLimit}`)
          )
        )
        .returning({ id: coupons.id });

      if (!updatedCoupon.length) {
        throw new Error("Coupon usage limit reached");
      }

      if (data.userId) {
        await tx
          .insert(couponUsage)
          .values({ couponId: data.couponId, userId: data.userId });
      }
    }

    return order;
  });
}

export async function getOrdersByUser(userId: string, limit = 20, offset = 0) {
  const safeLimit = Math.min(Math.max(1, limit), 50);
  const safeOffset = Math.max(0, offset);

  return db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), isNull(orders.deletedAt)))
    .orderBy(desc(orders.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);
}

/** Batch-fetch user orders with their items in 2 queries (eliminates N+1 on /orders & /account). */
export async function getOrdersWithItemsByUser(userId: string, limit = 20, offset = 0) {
  const orderRows = await getOrdersByUser(userId, limit, offset);
  if (orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const itemRows = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productSnapshot: orderItems.productSnapshot,
      quantity: orderItems.quantity,
      unitPriceInPaisa: orderItems.unitPriceInPaisa,
      totalInPaisa: orderItems.totalInPaisa,
    })
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const itemsByOrderId = new Map<string, Array<(typeof itemRows)[number] & {
    productName: string | undefined;
    productImage: string | undefined;
    variantSelections: Record<string, string> | undefined;
  }>>();

  for (const item of itemRows) {
    const list = itemsByOrderId.get(item.orderId) ?? [];
    list.push({
      ...item,
      productName: item.productSnapshot?.name,
      productImage: item.productSnapshot?.imageUrl,
      variantSelections: item.productSnapshot?.selectedVariants,
    });
    itemsByOrderId.set(item.orderId, list);
  }

  return orderRows.map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));
}

export async function getOrderWithItems(orderId: string) {
  const order = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), isNull(orders.deletedAt)))
    .limit(1);
  if (!order.length) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const populatedItems = items.map((item) => ({
    ...item,
    productName: item.productSnapshot?.name,
    productImage: item.productSnapshot?.imageUrl,
    variantSelections: item.productSnapshot?.selectedVariants,
  }));

  return { ...order[0], items: populatedItems };
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0092") && digits.length >= 13) {
    return "0" + digits.slice(4);
  }
  if (digits.startsWith("92") && digits.length >= 11) {
    return "0" + digits.slice(2);
  }
  return digits;
}

export async function getOrderByIdOrNumber(identifier: string, phone?: string) {
  const cleanId = identifier.trim();
  const normalizedPhone = phone ? normalizePhone(phone) : "";
  if (!cleanId) return null;

  const conditions = [isNull(orders.deletedAt)];

  // Try to match UUID first, then fall back to ilike for orderNumber
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(cleanId)) {
    conditions.push(eq(orders.id, cleanId));
  } else {
    conditions.push(ilike(orders.orderNumber, cleanId));
  }

  const order = await db
    .select()
    .from(orders)
    .where(and(...conditions))
    .limit(1);

  if (!order.length) return null;

  if (normalizedPhone) {
    const orderPhone = normalizePhone(order[0].shippingAddress?.phone ?? "");
    if (!orderPhone || orderPhone !== normalizedPhone) {
      return null;
    }
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order[0].id));

  const populatedItems = items.map((item) => ({
    ...item,
    productName: item.productSnapshot?.name,
    productImage: item.productSnapshot?.imageUrl,
    variantSelections: item.productSnapshot?.selectedVariants,
  }));

  return { ...order[0], items: populatedItems };
}

export async function getOrdersByPhone(phone: string, limit = 20) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone || normalizedPhone.length < 7) return [];

  const last7 = normalizedPhone.slice(-7);
  const candidates = await db
    .select()
    .from(orders)
    .where(
      and(
        isNull(orders.deletedAt),
        sql`regexp_replace(coalesce(${orders.shippingAddress}->>'phone', ''), '\\D', '', 'g') LIKE ${"%" + last7}`
      )
    )
    .orderBy(desc(orders.createdAt))
    .limit(Math.min(limit, 50));

  return candidates.filter(
    (o) => normalizePhone(o.shippingAddress?.phone ?? "") === normalizedPhone
  );
}

export async function cancelOrder(orderId: string, userId: string) {
  return db.transaction(async (tx) => {
    // Atomically transition pending -> cancelled for the owning user
    const [cancelledOrder] = await tx
      .update(orders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.userId, userId),
          eq(orders.status, "pending"),
          isNull(orders.deletedAt)
        )
      )
      .returning();

    if (!cancelledOrder) {
      const existing = await tx
        .select({ status: orders.status })
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.userId, userId), isNull(orders.deletedAt)))
        .limit(1);
      if (!existing.length) return { error: "Order not found" };
      return { error: "Only pending orders can be cancelled" };
    }

    // Restore stock and totalSales for each item
    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    for (const item of items) {
      if (item.productId) {
        await tx
          .update(products)
          .set({
            stock: sql`CASE WHEN ${products.trackStock} THEN ${products.stock} + ${item.quantity} ELSE ${products.stock} END`,
            totalSales: sql`GREATEST(0, ${products.totalSales} - ${item.quantity})`,
          })
          .where(eq(products.id, item.productId));
      }
    }

    // Refund any coins spent on this order
    const spentRows = await tx
      .select({ amount: coinTransactions.amount })
      .from(coinTransactions)
      .where(
        and(
          eq(coinTransactions.orderId, orderId),
          eq(coinTransactions.userId, userId),
          eq(coinTransactions.reason, "spent_on_order")
        )
      );

    const coinsToRefund = spentRows.reduce((sum, r) => sum + Math.abs(r.amount), 0);
    if (coinsToRefund > 0) {
      await tx
        .update(users)
        .set({ coins: sql`${users.coins} + ${coinsToRefund}` })
        .where(eq(users.id, userId));

      await tx.insert(coinTransactions).values({
        userId,
        amount: coinsToRefund,
        reason: "order_cancel_refund",
        orderId,
      });
    }

    // Reverse coupon usage if a coupon was applied
    if (cancelledOrder.couponId) {
      await tx
        .update(coupons)
        .set({ usedCount: sql`GREATEST(0, ${coupons.usedCount} - 1)` })
        .where(eq(coupons.id, cancelledOrder.couponId));

      await tx
        .delete(couponUsage)
        .where(
          and(
            eq(couponUsage.couponId, cancelledOrder.couponId),
            eq(couponUsage.userId, userId)
          )
        );
    }

    return { success: true };
  });
}

export async function updateOrderStatus(
  orderId: string,
  data: { status?: string; trackingNumber?: string; isPaid?: boolean; adminNotes?: string }
) {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) return null;

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.status) updates.status = data.status;
    if (data.trackingNumber !== undefined) updates.trackingNumber = data.trackingNumber;
    if (data.isPaid !== undefined) updates.isPaid = data.isPaid;
    if (data.adminNotes !== undefined) updates.adminNotes = data.adminNotes;

    if (data.status === "shipped" && !existing.shippedAt) updates.shippedAt = new Date();
    if (data.status === "delivered" && !existing.deliveredAt) updates.deliveredAt = new Date();

    const [updated] = await tx
      .update(orders)
      .set(updates)
      .where(eq(orders.id, orderId))
      .returning();

    // Award order coins only after delivery (idempotent per order)
    if (
      data.status === "delivered" &&
      existing.status !== "delivered" &&
      existing.userId
    ) {
      const alreadyRewarded = await tx
        .select({ id: coinTransactions.id })
        .from(coinTransactions)
        .where(
          and(
            eq(coinTransactions.orderId, orderId),
            eq(coinTransactions.reason, "order_reward")
          )
        )
        .limit(1);

      if (!alreadyRewarded.length) {
        const [dbUser] = await tx
          .select({ isPro: users.isPro })
          .from(users)
          .where(eq(users.id, existing.userId))
          .limit(1);

        // Award order coins ONLY to active Pro members:
        // 4 coins per Rs. 100 spent (at 1 Coin = Rs. 0.50 => sustainable 2% cashback)
        const coinsEarned = dbUser?.isPro
          ? Math.floor((existing.subtotalInPaisa / 10000) * 4)
          : 0;

        if (coinsEarned > 0) {
          await tx
            .update(users)
            .set({ coins: sql`${users.coins} + ${coinsEarned}` })
            .where(eq(users.id, existing.userId));

          await tx.insert(coinTransactions).values({
            userId: existing.userId,
            amount: coinsEarned,
            reason: "order_reward",
            orderId,
          });
        }
      }
    }

    return updated;
  });
}

export async function getAdminOrders({
  status,
  search,
  limit = 20,
  offset = 0,
}: {
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const conditions: any[] = [isNull(orders.deletedAt)];
  if (status) {
    if (status === "active") {
      conditions.push(inArray(orders.status, ["pending", "confirmed", "processing", "shipped"]));
    } else if (status === "completed") {
      conditions.push(eq(orders.status, "delivered"));
    } else if (status === "cancelled") {
      conditions.push(inArray(orders.status, ["cancelled", "refunded"]));
    } else {
      conditions.push(eq(orders.status, status as any));
    }
  }
  if (search) {
    conditions.push(
      or(
        ilike(orders.orderNumber, `%${search}%`),
        ilike(users.name, `%${search}%`),
        ilike(users.email, `%${search}%`)
      )
    );
  }

  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safeOffset = Math.max(0, offset);

  return db
    .select({
      order: orders,
      user: { name: users.name, email: users.email },
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);
}

export async function getAdminOrdersPage({
  status,
  search,
  limit = 20,
  offset = 0,
}: {
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safeOffset = Math.max(0, offset);

  const conditions: any[] = [isNull(orders.deletedAt)];
  if (status && status !== "all") {
    if (status === "active") {
      conditions.push(inArray(orders.status, ["pending", "confirmed", "processing", "shipped"]));
    } else if (status === "completed") {
      conditions.push(eq(orders.status, "delivered"));
    } else if (status === "unverified") {
      conditions.push(eq(orders.isPaid, false));
      conditions.push(isNotNull(orders.paymentReceiptUrl));
    } else {
      conditions.push(eq(orders.status, status as any));
    }
  }
  if (search) {
    conditions.push(
      or(
        ilike(orders.orderNumber, `%${search}%`),
        ilike(users.name, `%${search}%`),
        ilike(users.email, `%${search}%`)
      )
    );
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [rows, countRows] = await Promise.all([
    db
      .select({
        order: orders,
        user: { name: users.name, email: users.email },
      })
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(safeLimit)
      .offset(safeOffset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .where(whereClause),
  ]);

  return {
    orders: rows,
    totalCount: countRows[0]?.count ?? 0,
  };
}

export async function getAdminNeedsActionStats() {
  const [
    pendingOrdersRes,
    receiptsToVerifyRes,
    lowStockRes,
    pendingProRes,
    pendingReviewsRes,
    unreadMessagesRes,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.status, "pending"), isNull(orders.deletedAt))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.isPaid, false),
          isNotNull(orders.paymentReceiptUrl),
          isNull(orders.deletedAt)
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(
        and(
          eq(products.isActive, true),
          eq(products.trackStock, true),
          isNull(products.deletedAt),
          lte(products.stock, products.lowStockThreshold)
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(membershipRequests)
      .where(eq(membershipRequests.status, "pending")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews)
      .where(eq(reviews.isApproved, false)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(contactMessages)
      .where(eq(contactMessages.isRead, false)),
  ]);

  const pendingOrders = pendingOrdersRes[0]?.count ?? 0;
  const receiptsToVerify = receiptsToVerifyRes[0]?.count ?? 0;
  const lowStockProducts = lowStockRes[0]?.count ?? 0;
  const pendingProRequests = pendingProRes[0]?.count ?? 0;
  const pendingReviews = pendingReviewsRes[0]?.count ?? 0;
  const unreadMessages = unreadMessagesRes[0]?.count ?? 0;

  return {
    pendingOrders,
    receiptsToVerify,
    lowStockProducts,
    pendingProRequests,
    pendingReviews,
    unreadMessages,
    total:
      pendingOrders +
      receiptsToVerify +
      lowStockProducts +
      pendingProRequests +
      pendingReviews +
      unreadMessages,
  };
}

export async function getActiveProMemberCount(): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.isPro, true), eq(users.isActive, true)));
  return rows[0]?.count ?? 0;
}

export async function getSalesReportData(
  daysOrRange: number | { days?: number; from?: string; to?: string } = 7
) {
  const opts = typeof daysOrRange === "number" ? { days: daysOrRange } : daysOrRange;
  const now = new Date();

  let since: Date;
  let until: Date = now;
  let safeDays: number;

  const parsedFrom = opts.from ? new Date(`${opts.from}T00:00:00.000Z`) : null;
  const parsedTo = opts.to ? new Date(`${opts.to}T23:59:59.999Z`) : null;

  if (
    parsedFrom &&
    parsedTo &&
    !Number.isNaN(parsedFrom.getTime()) &&
    !Number.isNaN(parsedTo.getTime()) &&
    parsedFrom <= parsedTo
  ) {
    since = parsedFrom;
    until = parsedTo;
    const rawDays = Math.ceil((until.getTime() - since.getTime()) / 86400000);
    safeDays = Math.min(365, Math.max(1, rawDays));
  } else {
    const d = opts.days ?? 7;
    safeDays = [1, 7, 30, 90].includes(d) ? d : 7;
    since = new Date(now);
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (safeDays - 1));
  }

  const prevSince = new Date(since);
  prevSince.setUTCDate(prevSince.getUTCDate() - safeDays);

  const [dailyRows, prevSummaryRows, paymentRows, topSellingRows] = await Promise.all([
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${orders.createdAt} AT TIME ZONE 'UTC'), 'YYYY-MM-DD')`,
        revenuePaisa: sql<number>`coalesce(sum(${orders.totalInPaisa}), 0)::int`,
        ordersCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "cancelled"),
          gte(orders.createdAt, since),
          lte(orders.createdAt, until)
        )
      )
      .groupBy(sql`date_trunc('day', ${orders.createdAt} AT TIME ZONE 'UTC')`),
    db
      .select({
        revenuePaisa: sql<number>`coalesce(sum(${orders.totalInPaisa}), 0)::int`,
        ordersCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "cancelled"),
          gte(orders.createdAt, prevSince),
          lte(orders.createdAt, since)
        )
      ),
    db
      .select({
        method: orders.paymentMethod,
        count: sql<number>`count(*)::int`,
        totalPaisa: sql<number>`coalesce(sum(${orders.totalInPaisa}), 0)::int`,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "cancelled"),
          gte(orders.createdAt, since),
          lte(orders.createdAt, until)
        )
      )
      .groupBy(orders.paymentMethod)
      .orderBy(desc(sql`coalesce(sum(${orders.totalInPaisa}), 0)`)),
    db
      .select({
        id: products.id,
        name: products.name,
        totalSales: products.totalSales,
        priceInPaisa: products.priceInPaisa,
      })
      .from(products)
      .where(and(eq(products.isActive, true), isNull(products.deletedAt)))
      .orderBy(desc(products.totalSales))
      .limit(5),
  ]);

  const dailySeries = zeroFillDailySeries(dailyRows, safeDays, until);
  const currentRevenuePaisa = dailySeries.reduce((s, d) => s + d.revenuePaisa, 0);
  const currentOrdersCount = dailySeries.reduce((s, d) => s + d.ordersCount, 0);

  return {
    days: safeDays,
    dailySeries,
    currentPeriod: {
      revenuePaisa: currentRevenuePaisa,
      ordersCount: currentOrdersCount,
    },
    previousPeriod: {
      revenuePaisa: Number(prevSummaryRows[0]?.revenuePaisa ?? 0),
      ordersCount: Number(prevSummaryRows[0]?.ordersCount ?? 0),
    },
    paymentBreakdown: paymentRows.map((p) => ({
      method: p.method,
      count: Number(p.count ?? 0),
      totalPaisa: Number(p.totalPaisa ?? 0),
    })),
    topSellingProducts: topSellingRows,
  };
}

export async function getFinancialSheetData(days = 30) {
  const safeDays = [7, 30, 90].includes(days) ? days : 30;
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (safeDays - 1));

  const [productRows, orderTotals] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        costPriceInPaisa: products.costPriceInPaisa,
        priceInPaisa: products.priceInPaisa,
        stock: products.stock,
        trackStock: products.trackStock,
        totalSales: products.totalSales,
      })
      .from(products)
      .where(isNull(products.deletedAt))
      .orderBy(desc(products.totalSales))
      .limit(100),
    db
      .select({
        grossSalesPaisa: sql<number>`coalesce(sum(${orders.totalInPaisa}), 0)::int`,
        deliveryFeesPaisa: sql<number>`coalesce(sum(${orders.shippingFeeInPaisa}), 0)::int`,
        discountsPaisa: sql<number>`coalesce(sum(${orders.discountInPaisa}), 0)::int`,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "cancelled"),
          gte(orders.createdAt, since)
        )
      ),
  ]);

  return {
    rows: productRows,
    summary: {
      grossSalesPaisa: Number(orderTotals[0]?.grossSalesPaisa ?? 0),
      deliveryFeesPaisa: Number(orderTotals[0]?.deliveryFeesPaisa ?? 0),
      discountsPaisa: Number(orderTotals[0]?.discountsPaisa ?? 0),
    },
  };
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────

export async function trackEvent(data: typeof analyticsEvents.$inferInsert) {
  // Fire-and-forget insert — don't await in request handlers
  db.insert(analyticsEvents).values(data).catch(() => {});
}

export async function getTopProducts(days = 7, limit = 10) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return db
    .select({
      productId: analyticsEvents.productId,
      views: sql<number>`count(*)::int`,
      productName: products.name,
      productSlug: products.slug,
      coverImage: sql<string>`(${products.images}->0->>'url')`,
    })
    .from(analyticsEvents)
    .leftJoin(products, eq(analyticsEvents.productId, products.id))
    .where(
      and(
        eq(analyticsEvents.eventType, "product_view"),
        gte(analyticsEvents.createdAt, since)
      )
    )
    .groupBy(analyticsEvents.productId, products.name, products.slug, products.images)
    .orderBy(desc(sql`count(*)`))
    .limit(limit);
}

export async function getConversionFunnel(days = 7) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const result = await db
    .select({
      eventType: analyticsEvents.eventType,
      count: sql<number>`count(*)::int`,
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.createdAt, since))
    .groupBy(analyticsEvents.eventType);

  const map = Object.fromEntries(result.map((r) => [r.eventType, r.count]));
  return {
    views: map["product_view"] ?? 0,
    addToCart: map["add_to_cart"] ?? 0,
    checkoutStart: map["checkout_start"] ?? 0,
    purchase: map["purchase"] ?? 0,
  };
}

export async function getRevenueStats() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [today, week, month, allTime] = await Promise.all([
    db.select({ total: sql<number>`coalesce(sum(${orders.totalInPaisa}),0)::int`, count: sql<number>`count(*)::int` })
      .from(orders).where(and(gte(orders.createdAt, todayStart), eq(orders.status, "delivered"))),
    db.select({ total: sql<number>`coalesce(sum(${orders.totalInPaisa}),0)::int`, count: sql<number>`count(*)::int` })
      .from(orders).where(and(gte(orders.createdAt, weekStart), eq(orders.status, "delivered"))),
    db.select({ total: sql<number>`coalesce(sum(${orders.totalInPaisa}),0)::int`, count: sql<number>`count(*)::int` })
      .from(orders).where(and(gte(orders.createdAt, monthStart), eq(orders.status, "delivered"))),
    db.select({ total: sql<number>`coalesce(sum(${orders.totalInPaisa}),0)::int`, count: sql<number>`count(*)::int` })
      .from(orders).where(eq(orders.status, "delivered")),
  ]);

  return {
    today: today[0],
    week: week[0],
    month: month[0],
    allTime: allTime[0],
  };
}

// ─── REVIEWS ──────────────────────────────────────────────────────────────────

export async function getApprovedReviews(productId: string) {
  return db
    .select({
      review: reviews,
      userName: sql<string>`COALESCE(${users.name}, ${reviews.guestName})`,
      userImage: users.image,
    })
    .from(reviews)
    .leftJoin(users, eq(reviews.userId, users.id))
    .where(
      and(eq(reviews.productId, productId), eq(reviews.isApproved, true))
    )
    .orderBy(desc(reviews.isFeatured), desc(reviews.createdAt))
    .limit(20);
}

export async function submitReview(data: typeof reviews.$inferInsert) {
  const [review] = await db.insert(reviews).values(data).returning();
  // Update rating immediately but only count approved reviews
  await updateProductRating(data.productId);
  return review;
}

export async function approveReview(reviewId: string) {
  const [review] = await db
    .update(reviews)
    .set({ isApproved: true })
    .where(eq(reviews.id, reviewId))
    .returning();
  if (review) await updateProductRating(review.productId);
  return review;
}

// ─── USERS ────────────────────────────────────────────────────────────────────

export async function getUserByEmail(email: string) {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserById(id: string) {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function addCoins(userId: string, amount: number, reason: string, orderId?: string) {
  // Execute sequentially since neon-http doesn't support transactions
  await db
    .update(users)
    .set({ coins: sql`${users.coins} + ${amount}` })
    .where(eq(users.id, userId));
  await db.insert(coinTransactions).values({ userId, amount, reason, orderId });
}

// ─── WISHLIST ─────────────────────────────────────────────────────────────────

export async function toggleWishlist(userId: string, productId: string) {
  const existing = await db
    .select()
    .from(wishlists)
    .where(
      and(eq(wishlists.userId, userId), eq(wishlists.productId, productId))
    )
    .limit(1);

  if (existing.length) {
    await db
      .delete(wishlists)
      .where(
        and(eq(wishlists.userId, userId), eq(wishlists.productId, productId))
      );
    return { action: "removed" };
  }

  await db.insert(wishlists).values({ userId, productId });
  return { action: "added" };
}

export async function getUserWishlist(userId: string) {
  return db
    .select({ product: products })
    .from(wishlists)
    .innerJoin(products, eq(wishlists.productId, products.id))
    .where(
      and(
        eq(wishlists.userId, userId),
        eq(products.isActive, true),
        isNull(products.deletedAt)
      )
    );
}

// ─── BLOG POSTS ───────────────────────────────────────────────────────────────

export async function getPublishedBlogPosts(limit = 10, offset = 0) {
  const safeLimit = Math.min(Math.max(1, limit), 50);
  const safeOffset = Math.max(0, offset);

  return db
    .select({
      id: blogPosts.id,
      title: blogPosts.title,
      slug: blogPosts.slug,
      excerpt: blogPosts.excerpt,
      coverImageUrl: blogPosts.coverImageUrl,
      authorName: blogPosts.authorName,
      tags: blogPosts.tags,
      publishedAt: blogPosts.publishedAt,
      updatedAt: blogPosts.updatedAt,
    })
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(safeLimit)
    .offset(safeOffset);
}

export async function getBlogPost(slug: string) {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function getAllBlogPosts() {
  return db
    .select()
    .from(blogPosts)
    .orderBy(desc(blogPosts.createdAt));
}

export async function upsertBlogPost(data: typeof blogPosts.$inferInsert & { id?: string }) {
  if (data.id) {
    return db
      .update(blogPosts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(blogPosts.id, data.id))
      .returning();
  }
  return db.insert(blogPosts).values(data).returning();
}

export async function deleteBlogPost(id: string) {
  return db.delete(blogPosts).where(eq(blogPosts.id, id)).returning();
}

export async function getOrderStatusCounts() {
  const rows = await db
    .select({
      status: orders.status,
      count: sql<number>`count(*)::int`,
    })
    .from(orders)
    .where(isNull(orders.deletedAt))
    .groupBy(orders.status);

  const counts = {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    all: 0,
  };

  for (const row of rows) {
    counts.all += row.count;
    if (row.status === "pending") counts.pending = row.count;
    else if (row.status === "confirmed") counts.confirmed = row.count;
    else if (row.status === "processing") counts.processing = row.count;
    else if (row.status === "shipped") counts.shipped = row.count;
    else if (row.status === "delivered") counts.delivered = row.count;
    else if (row.status === "cancelled" || row.status === "refunded") {
      counts.cancelled += row.count;
    }
  }

  return counts;
}
