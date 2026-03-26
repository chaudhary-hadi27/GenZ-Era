import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getProducts, upsertProduct } from "@/lib/db/queries";
import { slugify } from "@/lib/utils";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const ProductSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  shortDescription: z.string().max(300).optional(),
  priceRs: z.number().positive(),          // frontend sends Rs, we convert
  compareAtPriceRs: z.number().positive().optional(),
  costPriceRs: z.number().positive().optional(),
  stock: z.number().int().min(0),
  sku: z.string().max(100).optional(),
  images: z.array(z.object({
    url: z.string().url(),
    publicId: z.string(),
    alt: z.string(),
    isCover: z.boolean(),
  })).default([]),
  variants: z.array(z.object({
    type: z.string(),
    options: z.array(z.object({
      label: z.string(),
      priceModifier: z.number(),
      stock: z.number().int(),
    })),
  })).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  metaTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(320).optional(),
});

// GET /api/products
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId") ?? undefined;
  const featured = searchParams.has("featured") ? searchParams.get("featured") === "true" : undefined;
  const search = searchParams.get("search") ?? undefined;
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 100);
  const offset = Number(searchParams.get("offset") ?? 0);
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
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom role
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to save product" }, { status: 500 });
  }
}
