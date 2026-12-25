import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";
import { slugify } from "@/lib/utils";
import { isNull } from "drizzle-orm";

const ImportProductSchema = z.object({
  name: z.string().min(2).max(200),
  priceRs: z.number().positive(),
  compareAtPriceRs: z.number().positive().optional(),
  costPriceRs: z.number().positive().optional(),
  categoryName: z.string().max(100).optional(),
  sku: z.string().max(100).optional(),
  stock: z.number().int().min(0).default(0),
  trackStock: z.boolean().default(false),
  shortDescription: z.string().max(300).optional(),
  description: z.string().optional(),
  variants: z
    .array(
      z.object({
        type: z.string(),
        options: z.array(
          z.object({
            label: z.string(),
            priceModifier: z.number(),
            stock: z.number().int(),
          })
        ),
      })
    )
    .default([]),
});

const RequestSchema = z.object({
  products: z.array(ImportProductSchema).min(1).max(300),
});

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const { products: items } = RequestSchema.parse(body);

    const existingCategories = await db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(categories)
      .where(isNull(categories.deletedAt));

    const categoryMap = new Map<string, string>(
      existingCategories.map((c) => [c.name.toLowerCase(), c.id])
    );

    let createdCategories = 0;
    const rowsToInsert: Array<typeof products.$inferInsert> = [];

    for (const item of items) {
      let categoryId: string | null = null;
      if (item.categoryName?.trim()) {
        const cleanCat = item.categoryName.trim();
        const key = cleanCat.toLowerCase();
        if (categoryMap.has(key)) {
          categoryId = categoryMap.get(key)!;
        } else {
          const catSlug = `${slugify(cleanCat)}-${Date.now().toString(36).slice(-3)}`;
          const [createdCat] = await db
            .insert(categories)
            .values({ name: cleanCat, slug: catSlug, isActive: true })
            .returning({ id: categories.id });
          if (createdCat) {
            categoryMap.set(key, createdCat.id);
            categoryId = createdCat.id;
            createdCategories++;
          }
        }
      }

      const uniqueSuffix = `${Date.now().toString(36).slice(-4)}${Math.random()
        .toString(36)
        .slice(2, 5)}`;

      rowsToInsert.push({
        name: item.name,
        slug: `${slugify(item.name)}-${uniqueSuffix}`,
        categoryId,
        priceInPaisa: Math.round(item.priceRs * 100),
        compareAtPriceInPaisa: item.compareAtPriceRs
          ? Math.round(item.compareAtPriceRs * 100)
          : null,
        costPriceInPaisa: item.costPriceRs ? Math.round(item.costPriceRs * 100) : null,
        stock: item.stock,
        trackStock: item.trackStock,
        sku: item.sku ?? null,
        shortDescription: item.shortDescription ?? null,
        description: item.description ?? null,
        images: [],
        variants: item.variants,
        isActive: true,
        isFeatured: false,
      });
    }

    const inserted = await db
      .insert(products)
      .values(rowsToInsert)
      .returning({ id: products.id, name: products.name });

    revalidatePath("/", "layout");
    return NextResponse.json({
      imported: inserted.length,
      createdCategories,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(
        { error: e.issues[0]?.message || "Invalid Excel import data" },
        { status: 400 }
      );
    }
    console.error("[Product Excel Import]", e);
    return NextResponse.json({ error: "Failed to import products" }, { status: 500 });
  }
}
