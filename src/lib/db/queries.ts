/**
 * Database query functions
 * All queries are typed via Drizzle inference.
 * Denormalized counters (totalSales, totalViews, reviewCount, averageRating)
 * are updated here so we never run expensive COUNT() on hot paths.
 */

import { db } from "./index";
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
  gte,
  lte,
  sql,
} from "drizzle-orm";

// ─── HELPERS ──────────────────────────────────────────────────────────────────

/** Convert paisa → readable Rs string: 780000 → "7,800" */
export function paisaToRs(paisa: number): string {
  return (paisa / 100).toLocaleString("en-PK");
}

/** Rs → paisa: 7800 → 780000 */
export function rsToPaisa(rs: number): number {
  return Math.round(rs * 100);
}

/** Generate sequential order number */
export async function generateOrderNumber(): Promise<string> {
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders);
  const n = (result[0]?.count ?? 0) + 1;
  return `ORD-${String(n).padStart(4, "0")}`;
}

// ─── BRAND SETTINGS ───────────────────────────────────────────────────────────

export async function getBrandSettings() {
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
}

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

export async function getProductBySlug(slug: string) {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true), isNull(products.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProductById(id: string) {
  const rows = await db
    .select()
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
  if (search) conditions.push(like(products.name, `%${search}%`));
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

  return db
    .select()
    .from(products)
    .where(and(...conditions))
    .orderBy(orderMap[sortBy])
    .limit(limit)
    .offset(offset);
}

export async function getTrendingProducts(limit = 8) {
  // Most viewed in last 7 days — join analytics for recency weighting
  return db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), isNull(products.deletedAt)))
    .orderBy(desc(products.totalViews), desc(products.totalSales))
    .limit(limit);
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
    .select()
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
  categoryId: string | null
): Promise<typeof deals.$inferSelect | null> {
  const activeSql = and(
    eq(deals.isActive, true),
    isNull(deals.deletedAt),
    lte(deals.startsAt, new Date()),
    sql`(${deals.endsAt} IS NULL OR ${deals.endsAt} > NOW())`
  );

  // Priority: product-specific > category > all
  const allDeals = await db
    .select()
    .from(deals)
    .where(activeSql)
    .orderBy(desc(deals.startsAt));

  // Check product-specific
  const productDeal = allDeals.find(
    (d) => d.scope === "products" && (d.productIds as string[]).includes(productId)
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

/** Apply a deal to a price. Returns discounted price in paisa. */
export function applyDeal(
  priceInPaisa: number,
  deal: typeof deals.$inferSelect
): number {
  if (deal.type === "percentage") {
    return Math.round(priceInPaisa * (1 - deal.value / 100));
  }
  if (deal.type === "fixed") {
    return Math.max(0, priceInPaisa - deal.value);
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
  discountInPaisa: number;
  totalInPaisa: number;
  paymentMethod: typeof orders.$inferInsert["paymentMethod"];
  paymentReceiptUrl?: string;
  paymentReceiptPublicId?: string;
  source?: typeof orders.$inferInsert["source"];
  couponId?: string;
  couponCode?: string;
  notes?: string;
}) {
  const orderNumber = await generateOrderNumber();

  const [order] = await db
    .insert(orders)
    .values({
      orderNumber,
      userId: data.userId,
      shippingAddress: data.shippingAddress,
      subtotalInPaisa: data.subtotalInPaisa,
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
  await db.insert(orderItems).values(
    data.items.map((item) => ({
      orderId: order.id,
      productId: item.productId,
      productSnapshot: item.productSnapshot,
      quantity: item.quantity,
      unitPriceInPaisa: item.unitPriceInPaisa,
      totalInPaisa: item.quantity * item.unitPriceInPaisa,
    }))
  );

  // Decrement stock and increment totalSales for each product
  await Promise.all(
    data.items.map((item) =>
      db
        .update(products)
        .set({
          stock: sql`${products.stock} - ${item.quantity}`,
          totalSales: sql`${products.totalSales} + ${item.quantity}`,
        })
        .where(eq(products.id, item.productId))
    )
  );

  // Mark coupon as used
  if (data.couponId && data.userId) {
    await db
      .insert(couponUsage)
      .values({ couponId: data.couponId, userId: data.userId });
    await db
      .update(coupons)
      .set({ usedCount: sql`${coupons.usedCount} + 1` })
      .where(eq(coupons.id, data.couponId));
  }

  return order;
}

export async function getOrdersByUser(userId: string) {
  return db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), isNull(orders.deletedAt)))
    .orderBy(desc(orders.createdAt));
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

export async function getOrderByIdOrNumber(identifier: string) {
  const cleanId = identifier.trim();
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

export async function cancelOrder(orderId: string, userId: string) {
  // Validate ownership and status
  const orderRow = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId), isNull(orders.deletedAt)))
    .limit(1);

  if (!orderRow.length) return { error: "Order not found" };
  if (orderRow[0].status !== "pending") return { error: "Only pending orders can be cancelled" };

  // Get order items to restore stock
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  // Update order status
  await db.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(eq(orders.id, orderId));

  // Restore stock for each item
  for (const item of items) {
    if (item.productId) {
      await db.update(products).set({
        stock: sql`${products.stock} + ${item.quantity}`,
        totalSales: sql`${products.totalSales} - ${item.quantity}`,
      }).where(eq(products.id, item.productId));
    }
  }

  return { success: true };
}

export async function updateOrderStatus(
  orderId: string,
  data: { status?: string; trackingNumber?: string; isPaid?: boolean; adminNotes?: string }
) {
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (data.status) updates.status = data.status;
  if (data.trackingNumber !== undefined) updates.trackingNumber = data.trackingNumber;
  if (data.isPaid !== undefined) updates.isPaid = data.isPaid;
  if (data.adminNotes !== undefined) updates.adminNotes = data.adminNotes;

  if (data.status === "shipped") updates.shippedAt = new Date();
  if (data.status === "delivered") updates.deliveredAt = new Date();

  const [updated] = await db.update(orders).set(updates).where(eq(orders.id, orderId)).returning();
  return updated;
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

  return db
    .select({
      order: orders,
      user: { name: users.name, email: users.email },
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(limit)
    .offset(offset);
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
  return db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit)
    .offset(offset);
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
