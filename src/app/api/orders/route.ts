import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createOrder, getAdminOrders, validateCoupon, applyCoupon, getProductById } from "@/lib/db/queries";
import { z } from "zod";

const OrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    selectedVariants: z.record(z.string()).default({}),
  })).min(1),
  shippingAddress: z.object({
    name: z.string().min(2).max(100),
    phone: z.string().min(10).max(15),
    address: z.string().min(5).max(300),
    city: z.string().min(2).max(100),
    province: z.string().min(2).max(100),
  }),
  paymentMethod: z.enum(["cod", "jazzcash", "easypaisa", "bank_transfer", "card"]),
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
    const parsed = OrderSchema.parse(body);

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

    const totalInPaisa = subtotalInPaisa - discountInPaisa;

    const order = await createOrder({
      userId,
      shippingAddress: parsed.shippingAddress,
      items: lineItems,
      subtotalInPaisa,
      discountInPaisa,
      totalInPaisa,
      paymentMethod: parsed.paymentMethod,
      source: parsed.source,
      couponId,
      couponCode,
      notes: parsed.notes,
    });

    // Award coins: 1 coin per Rs. 100 spent
    if (userId) {
      const { addCoins } = await import("@/lib/db/queries");
      const coinsEarned = Math.floor(totalInPaisa / 10000); // 10000 paisa = Rs. 100 = 1 coin
      if (coinsEarned > 0) {
        await addCoins(userId, coinsEarned, "order_reward", order.id);
      }
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors }, { status: 400 });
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
