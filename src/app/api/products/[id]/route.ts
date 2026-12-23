import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { upsertProduct, deleteProduct } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";
import { ProductSchema } from "@/lib/validations/product";
import { z } from "zod";

const QuickPatchSchema = z.object({
  priceRs: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  trackStock: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

// PATCH /api/products/[id] — admin quick-edit price, stock, or active status
export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { error } = await requireAdmin();
  if (error) return error;

  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Product ID required" }, { status: 400 });

  try {
    const body = await req.json();
    const parsed = QuickPatchSchema.parse(body);
    const updates: Partial<typeof products.$inferInsert> = { updatedAt: new Date() };
    if (parsed.priceRs !== undefined) updates.priceInPaisa = Math.round(parsed.priceRs * 100);
    if (parsed.stock !== undefined) updates.stock = parsed.stock;
    if (parsed.trackStock !== undefined) updates.trackStock = parsed.trackStock;
    if (parsed.isActive !== undefined) updates.isActive = parsed.isActive;

    const [updated] = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ product: updated });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// PUT /api/products/[id] — admin only
export async function PUT(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { error } = await requireAdmin();
  if (error) return error;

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
      return NextResponse.json({ error: e.issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// DELETE /api/products/[id] — admin only
export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { error } = await requireAdmin();
  if (error) return error;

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
