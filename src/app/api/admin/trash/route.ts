import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, categories, orders, deals, coupons } from "@/lib/db/schema";
import { isNotNull, lte, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Auto-cleanup: Hard delete items older than 15 days
  const cutoff = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
  try {
    await Promise.all([
      db.delete(products).where(lte(products.deletedAt, cutoff)),
      db.delete(categories).where(lte(categories.deletedAt, cutoff)),
      db.delete(orders).where(lte(orders.deletedAt, cutoff)),
      db.delete(deals).where(lte(deals.deletedAt, cutoff)),
      db.delete(coupons).where(lte(coupons.deletedAt, cutoff)),
    ]);
  } catch (e) {
    console.error("[Trash API] Failed to auto-cleanup", e);
  }

  // Fetch current trash
  const [trashedProducts, trashedCategories, trashedOrders, trashedDeals, trashedCoupons] = await Promise.all([
    db.select().from(products).where(isNotNull(products.deletedAt)),
    db.select().from(categories).where(isNotNull(categories.deletedAt)),
    db.select().from(orders).where(isNotNull(orders.deletedAt)),
    db.select().from(deals).where(isNotNull(deals.deletedAt)),
    db.select().from(coupons).where(isNotNull(coupons.deletedAt)),
  ]);

  return NextResponse.json({
    products: trashedProducts,
    categories: trashedCategories,
    orders: trashedOrders,
    deals: trashedDeals,
    coupons: trashedCoupons,
  });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, type } = await req.json();
  if (!id || !type) return NextResponse.json({ error: "ID and type required" }, { status: 400 });

  try {
    const restoreData = { deletedAt: null, isActive: true };
    switch (type) {
      case "product":
        await db.update(products).set(restoreData).where(eq(products.id, id));
        break;
      case "category":
        await db.update(categories).set(restoreData).where(eq(categories.id, id));
        break;
      case "order":
        // Orders don't have isActive
        await db.update(orders).set({ deletedAt: null }).where(eq(orders.id, id));
        break;
      case "deal":
        await db.update(deals).set(restoreData).where(eq(deals.id, id));
        break;
      case "coupon":
        await db.update(coupons).set(restoreData).where(eq(coupons.id, id));
        break;
      default:
        return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to restore" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, type } = await req.json();
  if (!id || !type) return NextResponse.json({ error: "ID and type required" }, { status: 400 });

  try {
    switch (type) {
      case "product":
        await db.delete(products).where(eq(products.id, id));
        break;
      case "category":
        await db.delete(categories).where(eq(categories.id, id));
        break;
      case "order":
        await db.delete(orders).where(eq(orders.id, id));
        break;
      case "deal":
        await db.delete(deals).where(eq(deals.id, id));
        break;
      case "coupon":
        await db.delete(coupons).where(eq(coupons.id, id));
        break;
      default:
        return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to delete permanently" }, { status: 500 });
  }
}
