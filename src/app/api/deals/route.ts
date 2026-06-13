import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { deals } from "@/lib/db/schema";
import { getActiveDeals } from "@/lib/db/queries";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const DealSchema = z.object({
  name: z.string().min(2).max(150),
  type: z.enum(["percentage", "fixed", "buy_x_get_y", "bundle", "free_shipping"]),
  scope: z.enum(["all", "category", "products", "combo"]).default("all"),
  value: z.number().int().min(0).default(0),
  buyQuantity: z.number().int().positive().optional().nullable(),
  getQuantity: z.number().int().positive().optional().nullable(),
  minOrderInPaisa: z.number().int().min(0).default(0),
  categoryId: z.string().uuid().nullable().optional(),
  productIds: z.array(z.string().uuid()).default([]),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const activeDeal = await getActiveDeals();
  return NextResponse.json({ deals: activeDeal });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = DealSchema.parse(body);

    const [deal] = await db
      .insert(deals)
      .values({
        ...parsed,
        startsAt: new Date(parsed.startsAt),
        endsAt: parsed.endsAt ? new Date(parsed.endsAt) : null,
      })
      .returning();

    revalidatePath("/", "layout");
    return NextResponse.json({ deal }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to create deal" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing deal ID" }, { status: 400 });
    }

    if (Object.keys(rest).length > 1) {
      const parsed = DealSchema.partial().parse(rest);
      const updateData: any = { ...parsed };
      if (parsed.startsAt) updateData.startsAt = new Date(parsed.startsAt);
      if (parsed.endsAt !== undefined) updateData.endsAt = parsed.endsAt ? new Date(parsed.endsAt) : null;

      await db.update(deals).set(updateData).where(eq(deals.id, id));
    } else {
      if (rest.isActive !== undefined) {
        await db.update(deals).set({ isActive: rest.isActive }).where(eq(deals.id, id));
      }
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update deal" }, { status: 500 });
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
      return NextResponse.json({ error: "Missing deal ID" }, { status: 400 });
    }
    await db.delete(deals).where(eq(deals.id, id));
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete deal" }, { status: 500 });
  }
}
