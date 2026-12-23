"use client";

import Image from "next/image";
import { X } from "lucide-react";

export interface RelatedProductItem {
  id: string;
  name: string;
  images?: Array<{ url: string; isCover?: boolean }>;
  relationshipType?: string;
}

interface ProductRelatedSectionProps {
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  searchResults: RelatedProductItem[];
  searching: boolean;
  relatedProds: RelatedProductItem[];
  onAddRelated: (p: RelatedProductItem) => void;
  onRemoveRelated: (id: string) => void;
}

export function ProductRelatedSection({
  searchQuery,
  onSearchQueryChange,
  searchResults,
  searching,
  relatedProds,
  onAddRelated,
  onRemoveRelated,
}: ProductRelatedSectionProps) {
  return (
    <div className="col-span-2 space-y-3 p-4 bg-surface rounded-xl border border-border">
      <h3 className="font-bold text-sm text-brand">Related Products / Combos</h3>
      <p className="text-[10px] text-muted">
        Link other products to show as &quot;You might also like&quot; or &quot;Frequently bought
        together&quot;.
      </p>

      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Search products to link..."
          className="w-full px-3 py-2 rounded-lg border border-border text-xs outline-none focus:border-accent"
        />
        {searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg z-50 overflow-hidden">
            {searchResults.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onAddRelated(p)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-surface flex items-center gap-2 border-b border-border last:border-0"
              >
                <div className="w-6 h-6 rounded bg-muted flex-shrink-0 relative overflow-hidden">
                  {p.images?.[0] && (
                    <Image src={p.images[0].url} alt="" fill className="object-cover" />
                  )}
                </div>
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          </div>
        )}
        {searching && (
          <div className="absolute right-3 top-2.5 text-[10px] text-muted animate-pulse">
            Searching...
          </div>
        )}
      </div>

      {relatedProds.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {relatedProds.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 px-2 py-1 bg-surface border border-border rounded-lg text-[10px] font-semibold"
            >
              <span className="truncate max-w-[120px]">{p.name}</span>
              <button
                type="button"
                onClick={() => onRemoveRelated(p.id)}
                aria-label="Remove related product"
                className="text-red-500 hover:text-red-700"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
