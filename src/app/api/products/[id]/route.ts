import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { upsertProduct, deleteProduct } from "@/lib/db/queries";
import { slugify } from "@/lib/utils";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const ProductSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  shortDescription: z.string().max(300).optional(),
  priceRs: z.number().positive(),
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

// PUT /api/products/[id] — admin only
export async function PUT(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom role
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Product ID required" }, { status: 400 });

  try {
    const body = await req.json();
    const parsed = ProductSchema.parse(body);

    const slug = slugify(parsed.name) + "-" + id.split("-")[0]; // keep slug somewhat stable

    const result = await upsertProduct({
      ...parsed,
      id,
      slug,
      priceInPaisa: Math.round(parsed.priceRs * 100),
      compareAtPriceInPaisa: parsed.compareAtPriceRs
        ? Math.round(parsed.compareAtPriceRs * 100)
        : null,
      costPriceInPaisa: parsed.costPriceRs
        ? Math.round(parsed.costPriceRs * 100)
        : null,
    });

    return NextResponse.json({ product: result[0] }, { status: 200 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// DELETE /api/products/[id] — admin only
export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom role
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Product ID required" }, { status: 400 });

  try {
    const deleted = await deleteProduct(id);
    if (!deleted.length) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Product deleted successfully" }, { status: 200 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
