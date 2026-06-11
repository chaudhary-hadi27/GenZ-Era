"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import type { Category, products } from "@/lib/db/schema";
import Image from "next/image";
import { useRouter } from "next/navigation";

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
  "Bestseller", "Limited Edition", "Exclusive", "Premium Quality",
  "Trusted by 1000+", "New Arrival", "Most Popular",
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
  const [relatedProds, setRelatedProds] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  // Handle images state separately from react-hook-form
  const [images, setImages] = useState<Array<{ url: string; publicId: string; alt: string; isCover: boolean }>>([]);

  const isEditing = !!initialData;

  const { register, handleSubmit, setValue, watch, formState: { errors }, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isFeatured: false, stock: 0 },
  });

  // Load initial data when editing
  useEffect(() => {
    if (initialData && open) {
      reset({
        name: initialData.name,
        priceRs: initialData.priceInPaisa / 100,
        compareAtPriceRs: initialData.compareAtPriceInPaisa ? initialData.compareAtPriceInPaisa / 100 : undefined,
        costPriceRs: initialData.costPriceInPaisa ? initialData.costPriceInPaisa / 100 : undefined,
        stock: initialData.stock,
        categoryId: initialData.categoryId || undefined,
        description: initialData.description || undefined,
        shortDescription: initialData.shortDescription || undefined,
        sku: initialData.sku || undefined,
        isFeatured: initialData.isFeatured,
      });
      setImages((initialData.images as any) || []);
      fetchRelated(initialData.id);
    } else if (!initialData && open) {
       // Reset for 'add new'
       reset();
       setImages([]);
       setRelatedProds([]);
    }
  }, [initialData, reset, open]);

  async function fetchRelated(id: string) {
    try {
      const res = await fetch(`/api/products/${id}/related`);
      const data = await res.json();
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
  }, [searchQuery]);

  async function searchProducts(q: string) {
    setSearching(true);
    try {
      const res = await fetch(`/api/products?search=${encodeURIComponent(q)}&limit=5`);
      const data = await res.json();
      // Filter out the current product from results
      setSearchResults((data.products || []).filter((p: any) => p.id !== initialData?.id));
    } catch {
    } finally {
      setSearching(false);
    }
  }

  function addRelated(p: any) {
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


  function removeImage(indexToRemove: number) {
    setImages((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      // If cover was removed, make the first one cover
      if (updated.length > 0 && !updated.find((i) => i.isCover)) {
        updated[0].isCover = true;
      }
      return updated;
    });
  }

  function setCoverImage(indexToMakeCover: number) {
     setImages((prev) => prev.map((img, idx) => ({
         ...img,
         isCover: idx === indexToMakeCover
     })));
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      const payload = { ...data, images };
      if (!payload.categoryId) delete payload.categoryId;
      if (Number.isNaN(payload.compareAtPriceRs as any)) delete payload.compareAtPriceRs;
      if (Number.isNaN(payload.costPriceRs as any)) delete payload.costPriceRs;

      const endpoint = isEditing ? `/api/products/${initialData.id}` : "/api/products";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const productData = await res.json();
        const productId = isEditing ? initialData.id : productData.product.id;

        // Save related products
        await fetch(`/api/products/${productId}/related`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            relatedProductIds: relatedProds.map(r => r.id),
            relationshipType: "cross" 
          }),
        });

        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setOpen(false);
          router.refresh();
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
        const { category } = await res.json();
        setLocalCategories((prev) => [...prev, category]);
        setNewCatName("");
        setManagingCats(false);
        setValue("categoryId", category.id);
      }
    } catch (err) {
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
         <button className="text-xs px-2.5 py-1 rounded-lg border border-border hover:border-accent text-text hover:text-accent transition-colors" onClick={() => setOpen(true)}>
             ✏️ Edit
         </button>
      ) : (
         <Button onClick={() => setOpen(true)} variant="primary" size="md">
           + Add Product
         </Button>
      )}

      <Modal isOpen={open} onClose={() => setOpen(false)} title={isEditing ? "Edit Product" : "Add New Product"} size="lg">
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
                  <div className="absolute top-full left-0 right-0 mt-2 p-4 bg-surface border border-border rounded-2xl shadow-xl z-50 animate-scale-in">
                    <h4 className="font-bold text-xs text-brand mb-3 uppercase tracking-wider">Manage Categories</h4>
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="New category name..."
                          className="flex-1 px-3 py-2 rounded-lg border border-border text-sm outline-none focus:border-accent"
                          onKeyDown={(e) => e.key === "Enter" && createCategory()}
                        />
                        <button
                          type="button"
                          onClick={createCategory}
                          disabled={addingCat || !newCatName.trim()}
                          className="px-4 py-2 bg-brand text-white text-xs font-bold rounded-lg disabled:opacity-50"
                        >
                          {addingCat ? "..." : "Add"}
                        </button>
                      </div>
                      
                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {localCategories.map((c) => (
                          <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-surface group">
                            <span className="text-sm font-medium">{c.name}</span>
                            <button
                              type="button"
                              onClick={() => removeCategory(c.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-50 rounded transition-all"
                            >
                              🗑️
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="col-span-2">
                <Textarea label="Description" {...register("description")} placeholder="Describe your product…" rows={4} />
              </div>
              <div className="col-span-2">
                <Input label="Short Description" {...register("shortDescription")} placeholder="One-liner for product cards (max 300 chars)" />
              </div>
            </div>

            {/* Images section */}
            <div className="col-span-2 space-y-3 p-4 bg-surface rounded-xl border border-border">
              <div className="flex justify-between items-center">
                 <h3 className="font-bold text-sm text-brand">Product Images</h3>
                 <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    id="product-image-upload"
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const file of files) {
                        if (file.size > 5 * 1024 * 1024) {
                          alert(`"${file.name}" is too large (max 5 MB)`);
                          continue;
                        }
                        const fd = new FormData();
                        fd.append("file", file);
                        fd.append("type", "product");
                        try {
                          const res = await fetch("/api/upload", { method: "POST", body: fd });
                          const data = await res.json();
                          if (res.ok) {
                            setImages((prev) => [...prev, {
                              url: data.url,
                              publicId: data.publicId,
                              alt: "",
                              isCover: prev.length === 0,
                            }]);
                          } else {
                            alert("Upload failed: " + (data.error || "Unknown error"));
                          }
                        } catch {
                          alert("Upload failed — check your connection");
                        }
                      }
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="product-image-upload"
                    className="text-xs px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-surface transition-colors cursor-pointer"
                  >
                    🖼️ Upload Image
                  </label>
              </div>
              
              {images.length > 0 ? (
                 <div className="grid grid-cols-4 gap-3 mt-2">
                   {images.map((img, idx) => (
                      <div key={idx} className={`relative group aspect-square rounded-xl overflow-hidden border-2 ${img.isCover ? 'border-accent' : 'border-transparent'}`}>
                        <Image src={img.url} alt="Product Image" fill className="object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center gap-2">
                           {!img.isCover && (
                              <button type="button" onClick={() => setCoverImage(idx)} className="text-[10px] bg-surface text-black px-2 py-1 rounded">Make Cover</button>
                           )}
                           <button type="button" onClick={() => removeImage(idx)} className="text-[10px] bg-red-500 text-white px-2 py-1 rounded">Remove</button>
                        </div>
                        {img.isCover && <div className="absolute top-1 left-1 bg-accent text-white text-[10px] px-1.5 rounded">Cover</div>}
                      </div>
                   ))}
                 </div>
              ) : (
                <div className="text-xs text-muted py-4 text-center border-2 border-dashed border-border rounded-xl">
                   No images uploaded yet.
                </div>
              )}
            </div>

            {/* Related Products / Combos */}
            <div className="col-span-2 space-y-3 p-4 bg-surface rounded-xl border border-border">
              <h3 className="font-bold text-sm text-brand">Related Products / Combos</h3>
              <p className="text-[10px] text-muted">Link other products to show as "You might also like" or "Frequently bought together".</p>
              
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products to link..."
                  className="w-full px-3 py-2 rounded-lg border border-border text-xs outline-none focus:border-accent"
                />
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg z-50 overflow-hidden">
                    {searchResults.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addRelated(p)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-surface flex items-center gap-2 border-b border-border last:border-0"
                      >
                        <div className="w-6 h-6 rounded bg-muted flex-shrink-0 relative overflow-hidden">
                          {p.images?.[0] && <Image src={p.images[0].url} alt="" fill className="object-cover" />}
                        </div>
                        <span className="truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searching && <div className="absolute right-3 top-2.5 text-[10px] text-muted animate-pulse">Searching...</div>}
              </div>

              {relatedProds.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {relatedProds.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 px-2 py-1 bg-surface border border-border rounded-lg text-[10px] font-semibold">
                      <span className="truncate max-w-[120px]">{p.name}</span>
                      <button type="button" onClick={() => removeRelated(p.id)} className="text-red-500 hover:text-red-700">✕</button>
                    </div>
                  ))}
                </div>
              )}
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
