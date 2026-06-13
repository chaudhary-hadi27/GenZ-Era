import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { validateCoupon, applyCoupon } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { coupons } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

// POST /api/coupons/validate — public endpoint
export async function POST(req: NextRequest) {
  try {
    const { code, orderTotalRs } = await req.json();
    if (!code || !orderTotalRs) {
      return NextResponse.json({ error: "code and orderTotalRs required" }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    // @ts-expect-error
    const userId = session?.user?.id ?? null;

    const result = await validateCoupon(
      code,
      userId,
      Math.round(Number(orderTotalRs) * 100)
    );

    if (!result.valid || !result.coupon) {
      return NextResponse.json({ valid: false, error: result.error }, { status: 400 });
    }

    const discountPaisa = applyCoupon(
      Math.round(Number(orderTotalRs) * 100),
      result.coupon
    );

    return NextResponse.json({
      valid: true,
      code: result.coupon.code,
      type: result.coupon.type,
      discountRs: discountPaisa / 100,
      message:
        result.coupon.type === "free_shipping"
          ? "Free shipping applied!"
          : `You save Rs. ${(discountPaisa / 100).toLocaleString("en-PK")}`,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ valid: false, error: "Validation failed" }, { status: 500 });
  }
}

// GET /api/coupons — admin only
export async function GET() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    return NextResponse.json({ coupons: rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch coupons" }, { status: 500 });
  }
}

const CouponSchema = z.object({
  code: z.string().min(3).max(30).toUpperCase(),
  type: z.enum(["percentage", "fixed", "free_shipping", "first_order", "pro_only"]),
  value: z.number().int().min(0).default(0),
  minOrderRs: z.number().min(0).default(0),
  usageLimit: z.number().int().positive().nullable().default(null),
  perCustomerLimit: z.number().int().positive().default(1),
  expiresAt: z.string().datetime().nullable().optional(),
});

// PUT /api/coupons — create coupon (admin)
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CouponSchema.parse(body);

    const [coupon] = await db.insert(coupons).values({
      ...parsed,
      code: parsed.code.toUpperCase(),
      minOrderInPaisa: Math.round(parsed.minOrderRs * 100),
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
    }).returning();

    revalidatePath("/", "layout");
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { id, ...rest } = body;
    if (!id) {
      return NextResponse.json({ error: "Missing coupon ID" }, { status: 400 });
    }

    if (Object.keys(rest).length > 1) {
      const parsed = CouponSchema.partial().parse(rest);
      const updateData: any = { ...parsed };
      if (parsed.code) updateData.code = parsed.code.toUpperCase();
      if (parsed.minOrderRs !== undefined) updateData.minOrderInPaisa = Math.round(parsed.minOrderRs * 100);
      if (parsed.expiresAt !== undefined) updateData.expiresAt = parsed.expiresAt ? new Date(parsed.expiresAt) : null;

      await db.update(coupons).set(updateData).where(eq(coupons.id, id));
    } else {
      if (rest.isActive !== undefined) {
        await db.update(coupons).set({ isActive: rest.isActive }).where(eq(coupons.id, id));
      }
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing coupon ID" }, { status: 400 });
    }
    await db.delete(coupons).where(eq(coupons.id, id));
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete coupon" }, { status: 500 });
  }
}
