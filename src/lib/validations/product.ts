import { z } from "zod";

export const ProductSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  shortDescription: z.string().max(300).optional(),
  priceRs: z.number().positive(),
  compareAtPriceRs: z.number().positive().optional(),
  costPriceRs: z.number().positive().optional(),
  stock: z.number().int().min(0).default(0),
  trackStock: z.boolean().default(false),
  popupPriority: z.number().int().min(0).max(10).default(5),
  sku: z.string().max(100).optional(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        publicId: z.string(),
        alt: z.string(),
        isCover: z.boolean(),
        color: z.string().max(40).optional(),
        colors: z.array(z.string().max(40)).optional(),
        fit: z.enum(["contain", "cover"]).optional(),
        aspect: z.enum(["square", "portrait", "landscape"]).optional(),
        position: z.enum(["center", "top", "bottom"]).optional(),
        scale: z.number().min(50).max(160).optional(),
      })
    )
    .default([]),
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
    .optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  metaTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(320).optional(),
});

export type ProductInput = z.infer<typeof ProductSchema>;
