"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { Category } from "@/lib/db/schema";
import { Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

interface Props {
  categories: Category[];
  currentSearch: Record<string, string | undefined>;
}

export function ProductFilters({ categories, currentSearch }: Props) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const hasFilters = Boolean(
    currentSearch.categoryId ||
      currentSearch.minPrice ||
      currentSearch.maxPrice ||
      (currentSearch.sortBy && currentSearch.sortBy !== "createdAt")
  );

  function update(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const current: Record<string, string | undefined> = { ...currentSearch, ...updates };
    
    Object.entries(current).forEach(([k, v]) => {
      // Clean up empty values and page param
      if (v && k !== "page") params.set(k, v);
    });

    router.push(`/products?${params.toString()}`);
  }

  const clearAll = () => {
    router.push("/products");
    setIsModalOpen(false);
  };

  const sortOptions = [
    { value: "createdAt", label: "Newest First" },
    { value: "sales", label: "Best Selling" },
    { value: "rating", label: "Top Rated" },
    { value: "price_asc", label: "Price: Low → High" },
    { value: "price_desc", label: "Price: High → Low" },
  ];

  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const priceRanges = [
    { label: "Under 2K", min: "0", max: "2000" },
    { label: "2K–5K", min: "2000", max: "5000" },
    { label: "5K–15K", min: "5000", max: "15000" },
    { label: "15K+", min: "15000", max: "" },
  ];

  return (
    <>
      {/* Mobile Toggle */}
      <div className="lg:hidden flex items-center justify-between py-3 border-b border-border mb-4 sticky top-[var(--header-h)] bg-surface z-20">
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-xl shadow-sm text-sm font-bold text-brand"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters {hasFilters && <span className="w-2 h-2 bg-accent rounded-full" />}
        </button>

        <div className="flex gap-2 mr-2">
          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-bold text-accent px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Desktop Filter Bar */}
      <div className="hidden lg:flex items-center gap-4 py-4 border-b border-border mb-6">
        <div className="w-48">
          <Select
            label="Category"
            options={categoryOptions}
            value={currentSearch.categoryId ?? ""}
            onChange={(e) => update({ categoryId: e.target.value })}
            className="!min-height-[40px] py-1.5"
          />
        </div>

        <div className="w-48">
          <Select
            label="Sort By"
            options={sortOptions}
            value={currentSearch.sortBy ?? "createdAt"}
            onChange={(e) => update({ sortBy: e.target.value })}
            className="!min-height-[40px] py-1.5"
          />
        </div>

        <div className="flex-1 flex items-end gap-2">
          <div className="flex-1 max-w-[300px]">
            <label className="label">Price Range (Rs.)</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                defaultValue={currentSearch.minPrice}
                onBlur={(e) => update({ minPrice: e.target.value })}
                className="input !min-height-[40px] py-1.5 text-sm"
              />
              <input
                type="number"
                placeholder="Max"
                defaultValue={currentSearch.maxPrice}
                onBlur={(e) => update({ maxPrice: e.target.value })}
                className="input !min-height-[40px] py-1.5 text-sm"
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="btn-ghost text-xs font-bold text-accent h-[40px] px-3"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Mobile Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Filters & Sort"
        size="sm"
      >
        <div className="space-y-6">
          <Select
            label="Category"
            options={categoryOptions}
            value={currentSearch.categoryId ?? ""}
            onChange={(e) => update({ categoryId: e.target.value })}
          />

          <Select
            label="Sort By"
            options={sortOptions}
            value={currentSearch.sortBy ?? "createdAt"}
            onChange={(e) => update({ sortBy: e.target.value })}
          />

          <div>
            <label className="label">Price Range (Rs.)</label>
            <div className="flex gap-2 mb-3">
              <input
                type="number"
                placeholder="Min"
                defaultValue={currentSearch.minPrice}
                onBlur={(e) => update({ minPrice: e.target.value })}
                className="input text-sm"
              />
              <input
                type="number"
                placeholder="Max"
                defaultValue={currentSearch.maxPrice}
                onBlur={(e) => update({ maxPrice: e.target.value })}
                className="input text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {priceRanges.map((r) => (
                <button
                  key={r.label}
                  onClick={() => update({ minPrice: r.min, maxPrice: r.max })}
                  className={cn(
                    "text-xs py-2 rounded-lg border border-border transition-colors",
                    currentSearch.minPrice === r.min && currentSearch.maxPrice === r.max
                      ? "bg-accent border-accent text-white"
                      : "bg-surface text-muted hover:border-accent hover:text-accent"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              onClick={() => setIsModalOpen(false)}
              className="btn-primary flex-1 py-3"
            >
              Show Results
            </button>
            {hasFilters && (
              <button
                onClick={clearAll}
                className="btn-secondary px-6"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
