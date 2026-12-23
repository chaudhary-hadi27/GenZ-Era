import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createOrder, getAdminOrders, getActiveDeals, getBrandSettings, getProductById } from "@/lib/db/queries";
import { calculateOrderPricing } from "@/lib/pricing";
import { db } from "@/lib/db";
import { coupons, couponUsage, users } from "@/lib/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { formRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const OrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    selectedVariants: z.record(z.string(), z.string()).default({}),
  })).min(1),
  shippingAddress: z.object({
    name: z.string().min(2).max(100),
    phone: z.string().min(10).max(15),
    address: z.string().min(5).max(300),
    city: z.string().min(2).max(100),
    province: z.string().min(2).max(100),
  }),
  paymentMethod: z.enum(["cod", "jazzcash", "easypaisa", "bank_transfer", "card"]),
  paymentReceiptUrl: z.string().url().optional(),
  paymentReceiptPublicId: z.string().optional(),
  couponCode: z.string().max(30).optional(),
  source: z.enum(["website", "whatsapp", "instagram", "facebook", "phone", "walkin"]).default("website"),
  notes: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const limit = formRateLimiter.check(`orders:${getClientIp(req.headers)}`);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }
  const session = await getServerSession(authOptions);
  const userId: string | null = session?.user?.id ?? null;

  try {
    const body = await req.json();
    const parsed = OrderSchema.extend({ useCoins: z.boolean().optional() }).parse(body);

    if (parsed.paymentMethod !== "cod" && !parsed.paymentReceiptUrl) {
      return NextResponse.json({ error: "Payment receipt is required for digital payments" }, { status: 400 });
    }

    // Fetch products, active deals, store shipping settings, coupon, and user state
    const uniqueIds = [...new Set(parsed.items.map((item) => item.productId))];
    const [productRows, activeDeals, settings] = await Promise.all([
      Promise.all(uniqueIds.map((id) => getProductById(id))),
      getActiveDeals(),
      getBrandSettings(),
    ]);

    const productsById = new Map<string, NonNullable<(typeof productRows)[number]>>();
    for (const p of productRows) {
      if (p) productsById.set(p.id, p);
    }

    let couponRow: typeof coupons.$inferSelect | null = null;
    let couponUsageCountByUser = 0;
    if (parsed.couponCode) {
      const codeUpper = parsed.couponCode.trim().toUpperCase();
      const [foundCoupon] = await db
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

      if (!foundCoupon) {
        return NextResponse.json({ error: "Invalid coupon code" }, { status: 400 });
      }
      couponRow = foundCoupon;

      if (userId) {
        const [usage] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(couponUsage)
          .where(and(eq(couponUsage.couponId, foundCoupon.id), eq(couponUsage.userId, userId)));
        couponUsageCountByUser = usage?.count ?? 0;
      }
    }

    let userCoins = 0;
    let userIsPro = false;
    if (userId) {
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { coins: true, isPro: true },
      });
      userCoins = dbUser?.coins ?? 0;
      userIsPro = dbUser?.isPro ?? false;
    }

    const pricing = calculateOrderPricing({
      items: parsed.items,
      productsById,
      activeDeals,
      coupon: couponRow,
      couponUsageCountByUser,
      userId,
      userIsPro,
      userCoins,
      useCoins: Boolean(parsed.useCoins),
      deliveryFeeRs: settings.deliveryFee ?? 0,
      freeShippingThresholdRs: settings.freeShippingThreshold ?? 0,
    });

    if (!pricing.ok) {
      return NextResponse.json({ error: pricing.error }, { status: 400 });
    }

    const order = await createOrder({
      userId,
      shippingAddress: parsed.shippingAddress,
      items: pricing.lineItems,
      subtotalInPaisa: pricing.subtotalInPaisa,
      shippingFeeInPaisa: pricing.shippingFeeInPaisa,
      discountInPaisa: pricing.discountInPaisa,
      totalInPaisa: pricing.totalInPaisa,
      paymentMethod: parsed.paymentMethod,
      paymentReceiptUrl: parsed.paymentReceiptUrl,
      paymentReceiptPublicId: parsed.paymentReceiptPublicId,
      source: parsed.source,
      couponId: pricing.couponId,
      couponCode: pricing.couponCode,
      coinsUsed: pricing.coinsUsed,
      notes: parsed.notes,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

// GET /api/orders — admin only
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const limit = Math.min(Math.max(1, Number(searchParams.get("limit") ?? 20) || 20), 100);
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);

  try {
    const result = await getAdminOrders({ status, limit, offset });
    return NextResponse.json({ orders: result });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

// DELETE /api/orders — customer soft-hides own delivered/cancelled order history (never permanently deletes)
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId: string | null = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { orderId, clearAll } = await req.json();
    const { orders } = await import("@/lib/db/schema");
    const { and: and2, eq: eq2, inArray: inArray2, isNull: isNull2 } = await import("drizzle-orm");

    if (clearAll) {
      const hidden = await db
        .update(orders)
        .set({ deletedAt: new Date() })
        .where(
          and2(
            eq2(orders.userId, userId),
            isNull2(orders.deletedAt),
            inArray2(orders.status, ["delivered", "cancelled"])
          )
        )
        .returning({ id: orders.id });

      return NextResponse.json({ deleted: hidden.length });
    }

    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    const order = await db.query.orders.findFirst({
      where: and2(eq2(orders.id, orderId), eq2(orders.userId, userId), isNull2(orders.deletedAt)),
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.status !== "delivered" && order.status !== "cancelled") {
      return NextResponse.json(
        { error: "Can only delete delivered or cancelled orders" },
        { status: 400 }
      );
    }

    await db
      .update(orders)
      .set({ deletedAt: new Date() })
      .where(and2(eq2(orders.id, orderId), eq2(orders.userId, userId)));

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
