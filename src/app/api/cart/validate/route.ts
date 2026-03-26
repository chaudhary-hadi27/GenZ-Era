import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { inArray } from "drizzle-orm";

// POST /api/cart/validate — check which products still exist & are active
export async function POST(req: NextRequest) {
  try {
    const { productIds } = await req.json();
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json({ validIds: [] });
    }

    const existing = await db
      .select({ id: products.id })
      .from(products)
      .where(inArray(products.id, productIds));

    const validIds = existing.map((p) => p.id);
    return NextResponse.json({ validIds });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ validIds: [] });
  }
}
