"use client";

import type { Category } from "@/lib/db/schema";

interface CategoryQuickManagerProps {
  categories: Category[];
  newCatName: string;
  onNewCatNameChange: (val: string) => void;
  addingCat: boolean;
  onCreateCategory: () => void;
  onRemoveCategory: (id: string) => void;
}

export function CategoryQuickManager({
  categories,
  newCatName,
  onNewCatNameChange,
  addingCat,
  onCreateCategory,
  onRemoveCategory,
}: CategoryQuickManagerProps) {
  return (
    <div className="absolute top-full left-0 right-0 mt-2 p-4 bg-surface border border-border rounded-2xl shadow-xl z-50 animate-scale-in">
      <h4 className="font-bold text-xs text-brand mb-3 uppercase tracking-wider">
        Manage Categories
      </h4>
      <div className="space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => onNewCatNameChange(e.target.value)}
            placeholder="New category name..."
            className="flex-1 px-3 py-2 rounded-lg border border-border text-sm outline-none focus:border-accent"
            onKeyDown={(e) => e.key === "Enter" && onCreateCategory()}
          />
          <button
            type="button"
            onClick={onCreateCategory}
            disabled={addingCat || !newCatName.trim()}
            className="px-4 py-2 bg-brand text-white text-xs font-bold rounded-lg disabled:opacity-50"
          >
            {addingCat ? "..." : "Add"}
          </button>
        </div>

        <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-surface group">
              <span className="text-sm font-medium">{c.name}</span>
              <button
                type="button"
                onClick={() => onRemoveCategory(c.id)}
                className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-50 rounded transition-all"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
