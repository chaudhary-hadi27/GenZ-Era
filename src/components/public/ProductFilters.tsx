"use client";

import { useRouter } from "next/navigation";
import type { Category } from "@/lib/db/schema";

interface Props {
  categories: Category[];
  currentSearch: Record<string, string | undefined>;
}

export function ProductFilters({ categories, currentSearch }: Props) {
  const router = useRouter();

  function update(key: string, value: string) {
    const params = new URLSearchParams();
    const current: Record<string, string | undefined> = { ...currentSearch, [key]: value || undefined };
    Object.entries(current).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    params.delete("page");
    router.push(`/products?${params.toString()}`);
  }

  return (
    <div className="space-y-5">
      {/* Sort */}
      <div className="card-sm">
        <p className="text-xs font-bold text-muted uppercase tracking-wide mb-2">Sort By</p>
        <div className="space-y-1">
          {[
            { value: "createdAt", label: "Newest First" },
            { value: "sales", label: "Best Selling" },
            { value: "rating", label: "Top Rated" },
            { value: "price_asc", label: "Price: Low → High" },
            { value: "price_desc", label: "Price: High → Low" },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => update("sortBy", opt.value)}
              className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                (currentSearch.sortBy ?? "createdAt") === opt.value
                  ? "bg-accent/10 text-accent font-semibold"
                  : "text-muted hover:bg-surface hover:text-text"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <div className="card-sm">
          <p className="text-xs font-bold text-muted uppercase tracking-wide mb-2">Category</p>
          <div className="space-y-1">
            <button
              onClick={() => update("categoryId", "")}
              className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                !currentSearch.categoryId
                  ? "bg-accent/10 text-accent font-semibold"
                  : "text-muted hover:bg-surface hover:text-text"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => update("categoryId", cat.id)}
                className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                  currentSearch.categoryId === cat.id
                    ? "bg-accent/10 text-accent font-semibold"
                    : "text-muted hover:bg-surface hover:text-text"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="card-sm">
        <p className="text-xs font-bold text-muted uppercase tracking-wide mb-3">Price Range (Rs.)</p>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            defaultValue={currentSearch.minPrice}
            onBlur={(e) => update("minPrice", e.target.value)}
            className="input flex-1 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Max"
            defaultValue={currentSearch.maxPrice}
            onBlur={(e) => update("maxPrice", e.target.value)}
            className="input flex-1 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[
            { label: "Under 2K", min: "0", max: "2000" },
            { label: "2K–5K", min: "2000", max: "5000" },
            { label: "5K–15K", min: "5000", max: "15000" },
            { label: "15K+", min: "15000", max: "" },
          ].map((r) => (
            <button
              key={r.label}
              onClick={() => {
                update("minPrice", r.min);
                update("maxPrice", r.max);
              }}
              className="text-xs px-2.5 py-1 rounded-full border border-border text-muted hover:border-accent hover:text-accent transition-colors"
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
