"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
}

export function AdminProductsFilterBar({
  categories,
  initialSearch = "",
  initialCategory = "",
  initialFilter = "all",
}: {
  categories: CategoryOption[];
  initialSearch?: string;
  initialCategory?: string;
  initialFilter?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(initialSearch);

  function pushParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "all") params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    router.push(qs ? `/admin/products?${qs}` : "/admin/products");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: search.trim() });
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
      <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-initial">
        <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products or SKU…"
          className="input w-full sm:w-56 pl-9 pr-8 py-1.5 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              pushParams({ q: "" });
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-text"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      <select
        value={initialCategory}
        onChange={(e) => pushParams({ category: e.target.value })}
        aria-label="Filter by category"
        className="text-xs font-semibold rounded-xl border border-border bg-surface text-text px-3 py-2 outline-none focus:border-accent"
      >
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <select
        value={initialFilter}
        onChange={(e) => pushParams({ filter: e.target.value })}
        aria-label="Filter by stock status"
        className="text-xs font-semibold rounded-xl border border-border bg-surface text-text px-3 py-2 outline-none focus:border-accent"
      >
        <option value="all">All Status</option>
        <option value="active">Active Only</option>
        <option value="draft">Draft Only</option>
        <option value="low_stock">Low Stock</option>
        <option value="out_of_stock">Out of Stock</option>
      </select>
    </div>
  );
}
