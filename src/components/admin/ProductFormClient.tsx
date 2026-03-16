"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import type { Category } from "@/lib/db/schema";

const schema = z.object({
  name: z.string().min(2, "Name required"),
  priceRs: z.number({ invalid_type_error: "Price required" }).positive("Must be positive"),
  compareAtPriceRs: z.number().positive().optional().or(z.nan()),
  costPriceRs: z.number().positive().optional().or(z.nan()),
  stock: z.number({ invalid_type_error: "Stock required" }).int().min(0),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  shortDescription: z.string().max(300).optional(),
  sku: z.string().optional(),
  isFeatured: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

const PSYCH_WORDS = [
  "Bestseller", "Limited Edition", "Exclusive", "Premium Quality",
  "Trusted by 1000+", "New Arrival", "Most Popular",
];

export function ProductFormClient({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors }, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isFeatured: false, stock: 0 },
  });

  const description = watch("description") ?? "";

  function insertWord(word: string) {
    setValue("description", description + (description ? " " : "") + word);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      const payload = { ...data };
      if (!payload.categoryId) delete payload.categoryId;
      if (Number.isNaN(payload.compareAtPriceRs as any)) delete payload.compareAtPriceRs;
      if (Number.isNaN(payload.costPriceRs as any)) delete payload.costPriceRs;

      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSuccess(true);
        reset();
        setTimeout(() => {
          setSuccess(false);
          setOpen(false);
          window.location.reload();
        }, 1500);
      } else {
        const errorData = await res.json();
        alert("Failed to save product: " + (errorData.error ? JSON.stringify(errorData.error) : "Unknown error"));
      }
    } catch (err: any) {
      alert("Network error: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} variant="primary" size="md">
        + Add Product
      </Button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add New Product" size="lg">
        {success ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🎉</div>
            <p className="font-bold text-brand">Product saved successfully!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Input label="Product Name *" error={errors.name?.message} {...register("name")} placeholder="e.g. Nike Air Max Pro 2026" />
              </div>
              <Input label="Selling Price (Rs.) *" type="number" step="0.01" error={errors.priceRs?.message}
                {...register("priceRs", { valueAsNumber: true })} placeholder="7800" />
              <Input label="Compare-At Price (Rs.)" type="number" step="0.01"
                {...register("compareAtPriceRs", { valueAsNumber: true })} placeholder="12000 (crossed out)" />
              <Input label="Cost Price (Rs.) — Private" type="number" step="0.01"
                {...register("costPriceRs", { valueAsNumber: true })} placeholder="4200" />
              <Input label="Stock Quantity *" type="number" error={errors.stock?.message}
                {...register("stock", { valueAsNumber: true })} placeholder="50" />
              <Input label="SKU" {...register("sku")} placeholder="NK-AMP26" />
              <Select
                label="Category"
                options={[
                  { value: "", label: "No category" },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
                {...register("categoryId")}
              />
              <div className="col-span-2">
                <Textarea label="Description" {...register("description")} placeholder="Describe your product…" rows={4} />
              </div>
              <div className="col-span-2">
                <Input label="Short Description" {...register("shortDescription")} placeholder="One-liner for product cards (max 300 chars)" />
              </div>
            </div>

            {/* Psychological copy suggestions */}
            <div>
              <p className="label">💡 Power Words — click to add</p>
              <div className="flex flex-wrap gap-2">
                {PSYCH_WORDS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => insertWord(w)}
                    className="text-xs px-3 py-1.5 rounded-full border border-accent/30 text-accent bg-accent/5 hover:bg-accent/10 font-semibold transition-colors"
                  >
                    + {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <input type="checkbox" id="featured" {...register("isFeatured")} className="rounded" />
              <label htmlFor="featured" className="text-sm font-semibold text-text cursor-pointer">
                Featured product (shown in flash deals section)
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={saving} variant="primary" fullWidth>
                💾 Save Product
              </Button>
              <Button type="button" onClick={() => setOpen(false)} variant="secondary">
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
