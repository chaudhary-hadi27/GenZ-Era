import { NextRequest, NextResponse } from "next/server";
import { ilike, or, and, isNull, desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { orders, products, users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

// GET /api/admin/search?q=... — global Ctrl+K admin search
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ orders: [], products: [], customers: [] });
  }

  const pattern = `%${q}%`;

  const [orderRows, productRows, customerRows] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        totalInPaisa: orders.totalInPaisa,
      })
      .from(orders)
      .where(and(isNull(orders.deletedAt), ilike(orders.orderNumber, pattern)))
      .orderBy(desc(orders.createdAt))
      .limit(5),
    db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        priceInPaisa: products.priceInPaisa,
        stock: products.stock,
      })
      .from(products)
      .where(
        and(
          isNull(products.deletedAt),
          or(ilike(products.name, pattern), ilike(products.sku, pattern))
        )
      )
      .orderBy(desc(products.createdAt))
      .limit(5),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        isPro: users.isPro,
      })
      .from(users)
      .where(or(ilike(users.name, pattern), ilike(users.email, pattern)))
      .orderBy(desc(users.createdAt))
      .limit(5),
  ]);

  return NextResponse.json({
    orders: orderRows,
    products: productRows,
    customers: customerRows,
  });
}
