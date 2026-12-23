"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import type { Category, products } from "@/lib/db/schema";
import { useRouter } from "next/navigation";
import {
  ProductImagesSection,
  type ProductImageItem,
} from "./product-form/ProductImagesSection";
import {
  ProductRelatedSection,
  type RelatedProductItem,
} from "./product-form/ProductRelatedSection";
import { CategoryQuickManager } from "./product-form/CategoryQuickManager";

const schema = z.object({
  name: z.string().min(2, "Name required"),
  priceRs: z.number().positive("Must be positive"),
  compareAtPriceRs: z.number().positive().optional(),
  costPriceRs: z.number().positive().optional(),
  stock: z.number().int().min(0),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  shortDescription: z.string().max(300).optional(),
  sku: z.string().optional(),
  isFeatured: z.boolean(),
});

type FormData = z.infer<typeof schema>;
type Product = typeof products.$inferSelect;

const PSYCH_WORDS = [
  "Bestseller",
  "Limited Edition",
  "Exclusive",
  "Premium Quality",
  "Trusted by 1000+",
  "New Arrival",
  "Most Popular",
];

export function ProductFormClient({
  categories,
  initialData,
}: {
  categories: Category[];
  initialData?: Product;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);
  const [managingCats, setManagingCats] = useState(false);
  const [localCategories, setLocalCategories] = useState<Category[]>(categories);
  const [relatedProds, setRelatedProds] = useState<RelatedProductItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<RelatedProductItem[]>([]);
  const [searching, setSearching] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  const [images, setImages] = useState<ProductImageItem[]>([]);
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isFeatured: false, stock: 0 },
  });

  useEffect(() => {
    if (initialData && open) {
      reset({
        name: initialData.name,
        priceRs: initialData.priceInPaisa / 100,
        compareAtPriceRs: initialData.compareAtPriceInPaisa
          ? initialData.compareAtPriceInPaisa / 100
          : undefined,
        costPriceRs: initialData.costPriceInPaisa
          ? initialData.costPriceInPaisa / 100
          : undefined,
        stock: initialData.stock,
        categoryId: initialData.categoryId || undefined,
        description: initialData.description || undefined,
        shortDescription: initialData.shortDescription || undefined,
        sku: initialData.sku || undefined,
        isFeatured: initialData.isFeatured,
      });
      setImages((initialData.images as ProductImageItem[]) || []);
      fetchRelated(initialData.id);
    } else if (!initialData && open) {
      reset();
      setImages([]);
      setRelatedProds([]);
    }
  }, [initialData, reset, open]);

  async function fetchRelated(id: string) {
    try {
      const res = await fetch(`/api/products/${id}/related`);
      const data = (await res.json()) as { related?: RelatedProductItem[] };
      if (data.related) setRelatedProds(data.related);
    } catch {}
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim().length > 1) {
        searchProducts(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  async function searchProducts(q: string) {
    setSearching(true);
    try {
      const res = await fetch(`/api/products?search=${encodeURIComponent(q)}&limit=5`);
      const data = (await res.json()) as { products?: RelatedProductItem[] };
      setSearchResults((data.products || []).filter((p) => p.id !== initialData?.id));
    } catch {
    } finally {
      setSearching(false);
    }
  }

  function addRelated(p: RelatedProductItem) {
    if (relatedProds.find((r) => r.id === p.id)) return;
    setRelatedProds((prev) => [...prev, { ...p, relationshipType: "cross" }]);
    setSearchQuery("");
    setSearchResults([]);
  }

  function removeRelated(id: string) {
    setRelatedProds((prev) => prev.filter((r) => r.id !== id));
  }

  const description = watch("description") ?? "";

  function insertWord(word: string) {
    setValue("description", description + (description ? " " : "") + word);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      const payload = { ...data, images };
      if (!payload.categoryId) delete payload.categoryId;
      if (typeof payload.compareAtPriceRs === "number" && Number.isNaN(payload.compareAtPriceRs)) {
        delete payload.compareAtPriceRs;
      }
      if (typeof payload.costPriceRs === "number" && Number.isNaN(payload.costPriceRs)) {
        delete payload.costPriceRs;
      }

      const endpoint = isEditing ? `/api/products/${initialData.id}` : "/api/products";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const productData = (await res.json()) as { product: { id: string } };
        const productId = isEditing ? initialData.id : productData.product.id;

        await fetch(`/api/products/${productId}/related`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            relatedProductIds: relatedProds.map((r) => r.id),
            relationshipType: "cross",
          }),
        });

        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setOpen(false);
          router.refresh();
        }, 1500);
      } else {
        const errorData = (await res.json()) as { error?: unknown };
        alert(
          "Failed to save product: " +
            (errorData.error ? JSON.stringify(errorData.error) : "Unknown error")
        );
      }
    } catch (err) {
      alert("Network error: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setSaving(false);
    }
  }

  async function createCategory() {
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      if (res.ok) {
        const { category } = (await res.json()) as { category: Category };
        setLocalCategories((prev) => [...prev, category]);
        setNewCatName("");
        setManagingCats(false);
        setValue("categoryId", category.id);
      }
    } catch {
      alert("Failed to create category");
    } finally {
      setAddingCat(false);
    }
  }

  async function removeCategory(id: string) {
    if (!confirm("Are you sure? This will unassign this category from all products.")) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        setLocalCategories((prev) => prev.filter((c) => c.id !== id));
        if (watch("categoryId") === id) setValue("categoryId", "");
      }
    } catch {
      alert("Failed to delete category");
    }
  }

  return (
    <>
      {isEditing ? (
        <button
          className="text-xs px-2.5 py-1 rounded-lg border border-border hover:border-accent text-text hover:text-accent transition-colors"
          onClick={() => setOpen(true)}
        >
          ✏️ Edit
        </button>
      ) : (
        <Button onClick={() => setOpen(true)} variant="primary" size="md">
          + Add Product
        </Button>
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={isEditing ? "Edit Product" : "Add New Product"}
        size="lg"
      >
        {success ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🎉</div>
            <p className="font-bold text-brand">Product saved successfully!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Input
                  label="Product Name *"
                  error={errors.name?.message}
                  {...register("name")}
                  placeholder="e.g. Nike Air Max Pro 2026"
                />
              </div>
              <Input
                label="Selling Price (Rs.) *"
                type="number"
                step="0.01"
                error={errors.priceRs?.message}
                {...register("priceRs", { valueAsNumber: true })}
                placeholder="7800"
              />
              <Input
                label="Compare-At Price (Rs.)"
                type="number"
                step="0.01"
                {...register("compareAtPriceRs", { valueAsNumber: true })}
                placeholder="12000 (crossed out)"
              />
              <Input
                label="Cost Price (Rs.) — Private"
                type="number"
                step="0.01"
                {...register("costPriceRs", { valueAsNumber: true })}
                placeholder="4200"
              />
              <Input
                label="Stock Quantity *"
                type="number"
                error={errors.stock?.message}
                {...register("stock", { valueAsNumber: true })}
                placeholder="50"
              />
              <Input label="SKU" {...register("sku")} placeholder="NK-AMP26" />
              <div className="relative">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Select
                      label="Category"
                      options={[
                        { value: "", label: "No category" },
                        ...localCategories.map((c) => ({ value: c.id, label: c.name })),
                      ]}
                      {...register("categoryId")}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setManagingCats(!managingCats)}
                    className="mb-1 p-2.5 rounded-xl border border-border hover:bg-surface text-lg leading-none"
                    title="Manage Categories"
                  >
                    {managingCats ? "✕" : "➕"}
                  </button>
                </div>

                {managingCats && (
                  <CategoryQuickManager
                    categories={localCategories}
                    newCatName={newCatName}
                    onNewCatNameChange={setNewCatName}
                    addingCat={addingCat}
                    onCreateCategory={createCategory}
                    onRemoveCategory={removeCategory}
                  />
                )}
              </div>
              <div className="col-span-2">
                <Textarea
                  label="Description"
                  {...register("description")}
                  placeholder="Describe your product…"
                  rows={4}
                />
              </div>
              <div className="col-span-2">
                <Input
                  label="Short Description"
                  {...register("shortDescription")}
                  placeholder="One-liner for product cards (max 300 chars)"
                />
              </div>
            </div>

            <ProductImagesSection images={images} onChange={setImages} />

            <ProductRelatedSection
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              searchResults={searchResults}
              searching={searching}
              relatedProds={relatedProds}
              onAddRelated={addRelated}
              onRemoveRelated={removeRelated}
            />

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
                💾 {isEditing ? "Update Product" : "Save Product"}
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
