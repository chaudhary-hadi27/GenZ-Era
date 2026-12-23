import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { getProducts, upsertProduct } from "@/lib/db/queries";
import { slugify } from "@/lib/utils";
import { ProductSchema } from "@/lib/validations/product";
import { z } from "zod";

export const dynamic = "force-dynamic";

// GET /api/products
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId") ?? undefined;
  const featured = searchParams.has("featured") ? searchParams.get("featured") === "true" : undefined;
  const search = searchParams.get("search") ?? undefined;
  const limit = Math.min(Math.max(1, Number(searchParams.get("limit") ?? 20) || 20), 100);
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);
  const minRs = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined;
  const maxRs = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined;
  const sortBy = (searchParams.get("sortBy") as "createdAt" | "price_asc" | "price_desc" | "sales" | "rating") ?? "createdAt";

  try {
    const rows = await getProducts({
      categoryId,
      featured,
      limit,
      offset,
      search,
      minPaisa: minRs !== undefined ? minRs * 100 : undefined,
      maxPaisa: maxRs !== undefined ? maxRs * 100 : undefined,
      sortBy,
    });
    return NextResponse.json({ products: rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

// POST /api/products — admin only
export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = ProductSchema.parse(body);

    const slug = slugify(parsed.name) + "-" + Date.now().toString(36);

    const result = await upsertProduct({
      ...parsed,
      slug,
      priceInPaisa: Math.round(parsed.priceRs * 100),
      compareAtPriceInPaisa: parsed.compareAtPriceRs
        ? Math.round(parsed.compareAtPriceRs * 100)
        : null,
      costPriceInPaisa: parsed.costPriceRs
        ? Math.round(parsed.costPriceRs * 100)
        : null,
    });

    return NextResponse.json({ product: result[0] }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to save product" }, { status: 500 });
  }
}
