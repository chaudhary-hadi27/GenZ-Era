"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface VariantOption {
  label: string;
  priceModifier: number;
  stock: number;
}

interface VariantGroup {
  type: string;
  options: VariantOption[];
}

interface Props {
  variants: VariantGroup[];
  onSelect?: (selected: Record<string, string>) => void;
}

export function VariantSelector({ variants, onSelect }: Props) {
  const [selected, setSelected] = useState<Record<string, string>>({});

  function select(type: string, label: string) {
    const next = { ...selected, [type]: label };
    setSelected(next);
    onSelect?.(next);
  }

  const isColor = (type: string) =>
    ["color", "colour"].includes(type.toLowerCase());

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
  };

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
              const outOfStock = opt.stock === 0;

              if (isColor(group.type)) {
                const bgColor =
                  COLOR_MAP[opt.label.toLowerCase()] ?? opt.label;
                return (
                  <button
                    key={opt.label}
                    onClick={() => !outOfStock && select(group.type, opt.label)}
                    disabled={outOfStock}
                    title={opt.label}
                    className={cn(
                      "w-8 h-8 rounded-full border-2 transition-all",
                      isSelected
                        ? "border-brand scale-110"
                        : "border-transparent hover:border-border",
                      outOfStock && "opacity-30 cursor-not-allowed"
                    )}
                    style={{ background: bgColor }}
                  />
                );
              }

              return (
                <button
                  key={opt.label}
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
                  {opt.priceModifier > 0 && (
                    <span className="ml-1 text-xs text-muted">
                      +Rs.{opt.priceModifier / 100}
                    </span>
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
