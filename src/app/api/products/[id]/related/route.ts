import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { relatedProducts, products } from "@/lib/db/schema";
import { eq, and, inArray } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const related = await db
      .select({
        id: products.id,
        name: products.name,
        priceInPaisa: products.priceInPaisa,
        images: products.images,
        relationshipType: relatedProducts.relationshipType,
      })
      .from(relatedProducts)
      .innerJoin(products, eq(relatedProducts.relatedProductId, products.id))
      .where(eq(relatedProducts.productId, id));

    return NextResponse.json({ related });
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch related products" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const { relatedProductIds, relationshipType = "cross" } = await req.json();

    // Clear existing
    await db.delete(relatedProducts).where(eq(relatedProducts.productId, id));

    if (relatedProductIds && relatedProductIds.length > 0) {
      const values = relatedProductIds.map((rId: string, idx: number) => ({
        productId: id,
        relatedProductId: rId,
        relationshipType,
        sortOrder: idx,
      }));
      await db.insert(relatedProducts).values(values);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to update related products" }, { status: 500 });
  }
}
