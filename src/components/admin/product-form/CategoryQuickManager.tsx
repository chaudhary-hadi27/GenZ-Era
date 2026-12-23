"use client";

import { useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import type { Category } from "@/lib/db/schema";

interface CategoryQuickManagerProps {
  categories: Category[];
  newCatName: string;
  onNewCatNameChange: (val: string) => void;
  addingCat: boolean;
  onCreateCategory: () => void;
  onRenameCategory: (id: string, name: string) => Promise<void>;
  onRemoveCategory: (id: string) => void;
}

export function CategoryQuickManager({
  categories,
  newCatName,
  onNewCatNameChange,
  addingCat,
  onCreateCategory,
  onRenameCategory,
  onRemoveCategory,
}: CategoryQuickManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [renaming, setRenaming] = useState(false);

  async function submitRename(id: string) {
    if (!editingName.trim()) return;
    setRenaming(true);
    try {
      await onRenameCategory(id, editingName.trim());
      setEditingId(null);
      setEditingName("");
    } finally {
      setRenaming(false);
    }
  }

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
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onCreateCategory();
              }
            }}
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

        <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-glass group">
              {editingId === c.id ? (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="flex-1 px-2 py-1 text-xs rounded border border-border bg-surface"
                  />
                  <button
                    type="button"
                    disabled={renaming || !editingName.trim()}
                    onClick={() => submitRename(c.id)}
                    className="px-2 py-1 text-[10px] font-bold bg-accent text-white rounded"
                  >
                    {renaming ? "…" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel rename"
                    className="px-1.5 py-1 text-[10px] text-muted"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-sm font-medium truncate">{c.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id);
                        setEditingName(c.name);
                      }}
                      className="p-1 text-xs text-muted hover:text-brand rounded"
                      title="Rename category"
                      aria-label="Rename category"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCategory(c.id)}
                      className="p-1 text-xs text-red-500 hover:bg-red-50 rounded"
                      title="Delete category"
                      aria-label="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
