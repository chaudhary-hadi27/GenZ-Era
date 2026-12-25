"use client";

import { useState } from "react";
import { Palette, Plus, RefreshCw, Ruler, Trash2 } from "lucide-react";
import { getImageColors, type ProductImageItem } from "./ProductImagesSection";

export interface VariantOptionInput {
  label: string;
  priceModifier: number; // paisa (can be negative, 0, or positive)
  stock: number;
}

export interface VariantGroupInput {
  type: string;
  options: VariantOptionInput[];
}

interface ProductVariantsSectionProps {
  variants: VariantGroupInput[];
  onChange: React.Dispatch<React.SetStateAction<VariantGroupInput[]>>;
  images: ProductImageItem[];
  basePriceRs: number;
  trackStock: boolean;
}

export function ProductVariantsSection({
  variants,
  onChange,
  images,
  basePriceRs,
  trackStock,
}: ProductVariantsSectionProps) {
  const [newColor, setNewColor] = useState("");
  const [newSize, setNewSize] = useState("");

  const colorGroup = variants.find((v) => v.type.toLowerCase() === "color");
  const sizeGroup = variants.find((v) => v.type.toLowerCase() === "size");

  function upsertGroupOption(type: string, option: VariantOptionInput) {
    onChange((prev) => {
      const idx = prev.findIndex((g) => g.type.toLowerCase() === type.toLowerCase());
      if (idx === -1) {
        return [...prev, { type, options: [option] }];
      }
      const existing = prev[idx];
      if (existing.options.some((o) => o.label.toLowerCase() === option.label.toLowerCase())) {
        return prev;
      }
      return prev.map((g, i) =>
        i === idx ? { ...g, options: [...g.options, option] } : g
      );
    });
  }

  function updateOption(
    type: string,
    label: string,
    patch: Partial<VariantOptionInput>
  ) {
    onChange((prev) =>
      prev.map((g) => {
        if (g.type.toLowerCase() !== type.toLowerCase()) return g;
        return {
          ...g,
          options: g.options.map((o) =>
            o.label === label ? { ...o, ...patch } : o
          ),
        };
      })
    );
  }

  function removeOption(type: string, label: string) {
    onChange((prev) =>
      prev
        .map((g) => {
          if (g.type.toLowerCase() !== type.toLowerCase()) return g;
          return {
            ...g,
            options: g.options.filter((o) => o.label !== label),
          };
        })
        .filter((g) => g.options.length > 0)
    );
  }

  function syncColorsFromImages() {
    const unique = new Set<string>();
    for (const img of images) {
      for (const c of getImageColors(img)) {
        unique.add(c);
      }
    }
    for (const color of unique) {
      upsertGroupOption("Color", {
        label: color,
        priceModifier: 0,
        stock: trackStock ? 10 : 999,
      });
    }
  }

  function addCustomColor() {
    const clean = newColor.trim();
    if (!clean) return;
    upsertGroupOption("Color", {
      label: clean,
      priceModifier: 0,
      stock: trackStock ? 10 : 999,
    });
    setNewColor("");
  }

  function addCustomSize() {
    const clean = newSize.trim();
    if (!clean) return;
    upsertGroupOption("Size", {
      label: clean,
      priceModifier: 0,
      stock: trackStock ? 10 : 999,
    });
    setNewSize("");
  }

  const renderOptionCard = (groupType: string, opt: VariantOptionInput, isColor: boolean) => {
    const diffRs = opt.priceModifier / 100;
    const effectiveRs = Math.max(0, (Number(basePriceRs) || 0) + diffRs);

    return (
      <div
        key={opt.label}
        className="p-3 rounded-xl border border-border bg-card-bg space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isColor && (
              <span
                className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: opt.label.toLowerCase() }}
              />
            )}
            <span className="text-xs font-bold text-brand truncate">{opt.label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-border text-text">
              Final: Rs. {effectiveRs.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => removeOption(groupType, opt.label)}
              aria-label={`Remove ${opt.label}`}
              className="p-1 text-danger hover:bg-danger/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-center justify-between gap-2 bg-surface px-2.5 py-1.5 rounded-lg border border-border text-xs">
            <span className="text-muted font-medium shrink-0">Price +/- (Rs.)</span>
            <input
              type="number"
              step="1"
              value={diffRs}
              onChange={(e) =>
                updateOption(groupType, opt.label, {
                  priceModifier: Math.round((Number(e.target.value) || 0) * 100),
                })
              }
              aria-label={`${opt.label} price modifier`}
              className="w-24 text-right font-bold bg-transparent outline-none text-text"
            />
          </label>

          {trackStock ? (
            <label className="flex items-center justify-between gap-2 bg-surface px-2.5 py-1.5 rounded-lg border border-border text-xs">
              <span className="text-muted font-medium shrink-0">Stock Qty</span>
              <input
                type="number"
                min={0}
                step="1"
                value={opt.stock}
                onChange={(e) =>
                  updateOption(groupType, opt.label, {
                    stock: Math.max(0, parseInt(e.target.value, 10) || 0),
                  })
                }
                aria-label={`${opt.label} stock`}
                className="w-20 text-right font-bold bg-transparent outline-none text-text"
              />
            </label>
          ) : (
            <div className="flex items-center justify-between bg-surface px-2.5 py-1.5 rounded-lg border border-border text-xs text-muted">
              <span>Stock</span>
              <span className="font-semibold text-text">Unlimited</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="col-span-2 space-y-4 p-4 bg-surface rounded-xl border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-sm text-brand flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-accent" />
            Colors &amp; Custom Options
          </h3>
          <p className="text-[11px] text-muted">
            Image colors sync here automatically. Adjust price (+/- Rs.) only if a color or size costs differently.
          </p>
        </div>
        {images.some((img) => getImageColors(img).length > 0) && (
          <button
            type="button"
            onClick={syncColorsFromImages}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-border bg-card-bg hover:border-accent font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5 text-accent" />
            Re-sync Colors
          </button>
        )}
      </div>

      {/* Color options */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomColor();
              }
            }}
            placeholder="Add extra color (e.g. Matte Black, Gold)…"
            className="input flex-1 py-2 text-xs"
          />
          <button
            type="button"
            onClick={addCustomColor}
            className="btn-secondary text-xs px-3.5 py-2 inline-flex items-center justify-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Color
          </button>
        </div>

        {colorGroup && colorGroup.options.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {colorGroup.options.map((opt) => renderOptionCard(colorGroup.type, opt, true))}
          </div>
        )}
      </div>

      {/* Size / Custom options */}
      <div className="space-y-2.5 pt-3 border-t border-border/60">
        <div className="flex items-center gap-1.5 text-xs font-bold text-brand">
          <Ruler className="w-3.5 h-3.5 text-accent" />
          <span>Sizes / Custom Options</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
            placeholder="Add size or option (e.g. M, L, XL, 64GB)…"
            className="input flex-1 py-2 text-xs"
          />
          <button
            type="button"
            onClick={addCustomSize}
            className="btn-secondary text-xs px-3.5 py-2 inline-flex items-center justify-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Option
          </button>
        </div>

        {sizeGroup && sizeGroup.options.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {sizeGroup.options.map((opt) => renderOptionCard(sizeGroup.type, opt, false))}
          </div>
        )}
      </div>
    </div>
  );
}
