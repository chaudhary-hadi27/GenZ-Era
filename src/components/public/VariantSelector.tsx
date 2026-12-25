"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface VariantOption {
  label: string;
  priceModifier: number;
  stock: number;
}

export interface VariantGroup {
  type: string;
  options: VariantOption[];
}

interface Props {
  variants: VariantGroup[];
  selected?: Record<string, string>;
  onSelect?: (selected: Record<string, string>) => void;
  trackStock?: boolean;
}

const COLOR_MAP: Record<string, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#10b981",
  black: "#1e293b",
  white: "#f8fafc",
  yellow: "#f59e0b",
  pink: "#ec4899",
  purple: "#8b5cf6",
  orange: "#f97316",
  grey: "#6b7280",
  gray: "#6b7280",
  navy: "#1e3a5f",
  brown: "#92400e",
  beige: "#e5d3b3",
  gold: "#d97706",
};

export function VariantSelector({
  variants,
  selected: controlledSelected,
  onSelect,
  trackStock = true,
}: Props) {
  const [internalSelected, setInternalSelected] = useState<Record<string, string>>({});
  const selected = controlledSelected ?? internalSelected;

  function select(type: string, label: string) {
    const next = { ...selected, [type]: label };
    if (!controlledSelected) setInternalSelected(next);
    onSelect?.(next);
  }

  const isColor = (type: string) =>
    ["color", "colour"].includes(type.toLowerCase());

  function formatMod(mod: number) {
    if (!mod) return null;
    const rs = Math.abs(mod) / 100;
    return `${mod > 0 ? "+" : "-"}Rs.${rs.toLocaleString()}`;
  }

  return (
    <div className="space-y-4 mb-5">
      {variants.map((group) => (
        <div key={group.type}>
          <p className="text-sm font-bold text-text mb-2 capitalize">
            {group.type}
            {selected[group.type] && (
              <span className="font-normal text-muted ml-1.5">
                — {selected[group.type]}
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {group.options.map((opt) => {
              const isSelected = selected[group.type] === opt.label;
              const outOfStock = trackStock && opt.stock === 0;
              const modText = formatMod(opt.priceModifier);

              if (isColor(group.type)) {
                const bgColor =
                  COLOR_MAP[opt.label.toLowerCase()] ?? opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => !outOfStock && select(group.type, opt.label)}
                    disabled={outOfStock}
                    title={modText ? `${opt.label} (${modText})` : opt.label}
                    className={cn(
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 text-xs font-semibold transition-all",
                      isSelected
                        ? "border-accent bg-accent/10 text-brand shadow-xs"
                        : "border-border bg-surface text-text hover:border-accent/40",
                      outOfStock && "opacity-35 cursor-not-allowed line-through"
                    )}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: bgColor }}
                    />
                    <span>{opt.label}</span>
                    {modText && (
                      <span className="text-[11px] font-bold text-accent">
                        {modText}
                      </span>
                    )}
                  </button>
                );
              }

              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => !outOfStock && select(group.type, opt.label)}
                  disabled={outOfStock}
                  className={cn(
                    "px-4 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                    isSelected
                      ? "border-accent text-accent bg-accent/5"
                      : "border-border text-text hover:border-accent/40",
                    outOfStock &&
                      "opacity-40 cursor-not-allowed line-through"
                  )}
                >
                  {opt.label}
                  {modText && (
                    <span className="ml-1.5 text-xs text-muted">{modText}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
