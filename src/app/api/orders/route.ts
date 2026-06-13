import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createOrder, getAdminOrders, validateCoupon, applyCoupon, getProductById } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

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
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  const userId: string | null = session?.user?.id ?? null;

  try {
    const body = await req.json();
    const parsed = OrderSchema.extend({ useCoins: z.boolean().optional() }).parse(body);

    if (parsed.paymentMethod !== "cod" && !parsed.paymentReceiptUrl) {
      return NextResponse.json({ error: "Payment receipt is required for digital payments" }, { status: 400 });
    }

    // Fetch products and compute prices server-side (never trust client prices)
    const productRows = await Promise.all(
      parsed.items.map((item) => getProductById(item.productId))
    );

    // Validate stock and build line items
    const lineItems = [];
    for (let i = 0; i < parsed.items.length; i++) {
      const item = parsed.items[i];
      const product = productRows[i];
      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${item.productId}` },
          { status: 400 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}` },
          { status: 400 }
        );
      }

      const coverImage = (product.images as Array<{ url: string; isCover: boolean }>)?.[0]?.url ?? "";
      lineItems.push({
        productId: product.id,
        productSnapshot: {
          name: product.name,
          sku: product.sku,
          imageUrl: coverImage,
          selectedVariants: item.selectedVariants,
        },
        quantity: item.quantity,
        unitPriceInPaisa: product.priceInPaisa,
      });
    }

    const subtotalInPaisa = lineItems.reduce(
      (sum, i) => sum + i.unitPriceInPaisa * i.quantity,
      0
    );

    // Validate coupon
    let discountInPaisa = 0;
    let couponId: string | undefined;
    let couponCode: string | undefined;

    if (parsed.couponCode) {
      const { valid, coupon, error } = await validateCoupon(
        parsed.couponCode,
        userId,
        subtotalInPaisa
      );
      if (!valid) {
        return NextResponse.json({ error }, { status: 400 });
      }
      if (coupon) {
        discountInPaisa = applyCoupon(subtotalInPaisa, coupon);
        couponId = coupon.id;
        couponCode = coupon.code;
      }
    }

    // Handle Coin Discount (1 coin = Rs. 1 = 100 paisa)
    let coinDiscountInPaisa = 0;
    if (userId && parsed.useCoins) {
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { coins: true }
      });
      if (dbUser && dbUser.coins > 0) {
        // Can't use more coins than order total
        const remainingPaisa = subtotalInPaisa - discountInPaisa;
        const maxCoinsCanUse = Math.floor(remainingPaisa / 100);
        const coinsToUse = Math.min(dbUser.coins, maxCoinsCanUse);
        if (coinsToUse > 0) {
          coinDiscountInPaisa = coinsToUse * 100;
          const { addCoins } = await import("@/lib/db/queries");
          await addCoins(userId, -coinsToUse, "spent_on_order");
        }
      }
    }

    const totalInPaisa = subtotalInPaisa - discountInPaisa - coinDiscountInPaisa;

    const order = await createOrder({
      userId,
      shippingAddress: parsed.shippingAddress,
      items: lineItems,
      subtotalInPaisa,
      discountInPaisa: discountInPaisa + coinDiscountInPaisa,
      totalInPaisa,
      paymentMethod: parsed.paymentMethod,
      paymentReceiptUrl: parsed.paymentReceiptUrl,
      paymentReceiptPublicId: parsed.paymentReceiptPublicId,
      source: parsed.source,
      couponId,
      couponCode,
      notes: parsed.notes,
    });

    // Award coins: 10 coins per product item (20 for Pro members)
    if (userId) {
      const { addCoins } = await import("@/lib/db/queries");
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { isPro: true }
      });
      const isPro = dbUser?.isPro || false;
      
      const totalQuantity = parsed.items.reduce((sum, item) => sum + item.quantity, 0);
      const coinsEarned = totalQuantity * (isPro ? 20 : 10);
      
      if (coinsEarned > 0) {
        await addCoins(userId, coinsEarned, "order_reward", order.id);
      }
    }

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
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 100);
  const offset = Number(searchParams.get("offset") ?? 0);

  try {
    const result = await getAdminOrders({ status, limit, offset });
    return NextResponse.json({ orders: result });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

// DELETE /api/orders — customer deletes own order history
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  const userId: string | null = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { orderId, clearAll } = await req.json();
    const { orders, orderItems } = await import("@/lib/db/schema");
    const { and, eq: eq2 } = await import("drizzle-orm");

    if (clearAll) {
      // Delete all orders for this user that are delivered or cancelled
      const userOrders = await db
        .select({ id: orders.id, status: orders.status })
        .from(orders)
        .where(eq2(orders.userId, userId));
      
      const deletableOrders = userOrders.filter(
        (o) => o.status === "delivered" || o.status === "cancelled"
      );
      
      for (const o of deletableOrders) {
        await db.delete(orderItems).where(eq2(orderItems.orderId, o.id));
        await db.delete(orders).where(eq2(orders.id, o.id));
      }
      
      return NextResponse.json({ deleted: deletableOrders.length });
    }

    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    // Verify ownership and status
    const order = await db.query.orders.findFirst({
      where: and(eq2(orders.id, orderId), eq2(orders.userId, userId)),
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

    await db.delete(orderItems).where(eq2(orderItems.orderId, orderId));
    await db.delete(orders).where(eq2(orders.id, orderId));

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
