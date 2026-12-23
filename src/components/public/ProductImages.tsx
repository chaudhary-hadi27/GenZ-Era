"use client";

import { useState } from "react";
import Image from "next/image";

const COLOR_SWATCH_MAP: Record<string, string> = {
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
};

interface ProductImageItem {
  url: string;
  publicId: string;
  alt: string;
  isCover: boolean;
  color?: string;
}

interface Props {
  images: ProductImageItem[];
  productName: string;
}

export function ProductImages({ images, productName }: Props) {
  const [active, setActive] = useState(0);
  const cover = images[active]?.url ?? "/images/placeholder.webp";

  // Unique color tags present on images (if any)
  const colorEntries: Array<{ color: string; index: number }> = [];
  const seen = new Set<string>();
  images.forEach((img, idx) => {
    const c = img.color?.trim();
    if (c && !seen.has(c.toLowerCase())) {
      seen.add(c.toLowerCase());
      colorEntries.push({ color: c, index: idx });
    }
  });

  const activeColor = images[active]?.color;

  return (
    <div className="space-y-3">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-surface border border-border">
        <Image
          src={cover}
          alt={images[active]?.alt || productName}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        {activeColor && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold backdrop-blur-xs">
            Color: {activeColor}
          </span>
        )}
      </div>

      {colorEntries.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-xs font-semibold text-muted">Color:</span>
          {colorEntries.map(({ color, index }) => {
            const swatch = COLOR_SWATCH_MAP[color.toLowerCase()] ?? color;
            const selected = activeColor?.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                onClick={() => setActive(index)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold transition-all ${
                  selected
                    ? "border-accent bg-accent/10 text-brand"
                    : "border-border bg-surface text-muted hover:text-text"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/15"
                  style={{ backgroundColor: swatch }}
                />
                <span>{color}</span>
              </button>
            );
          })}
        </div>
      )}

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.publicId || i}
              type="button"
              onClick={() => setActive(i)}
              className={`relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                i === active
                  ? "border-accent"
                  : "border-border hover:border-accent/40"
              }`}
            >
              <Image
                src={img.url}
                alt={img.alt || `View ${i + 1}`}
                fill
                loading="lazy"
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
