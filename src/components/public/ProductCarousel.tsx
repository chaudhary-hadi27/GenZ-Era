"use client";

import { useRef } from "react";
import { ProductCard } from "./ProductCard";
import type { PricingProduct } from "@/lib/pricing";

interface ProductCarouselProps {
  products: PricingProduct[];
  title?: string;
}

export function ProductCarousel({ products, title }: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === "left" ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  if (products.length === 0) return null;

  return (
    <div className="relative group">
      {title && (
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="font-display font-bold text-xl text-brand">{title}</h2>
          <div className="gap-2 hidden md:flex">
            <button
              onClick={() => scroll("left")}
              className="w-8 h-8 rounded-full border border-border flex items-center justify-center bg-surface hover:border-accent hover:text-accent transition-all shadow-sm"
              aria-label="Previous"
            >
              ←
            </button>
            <button
              onClick={() => scroll("right")}
              className="w-8 h-8 rounded-full border border-border flex items-center justify-center bg-surface hover:border-accent hover:text-accent transition-all shadow-sm"
              aria-label="Next"
            >
              →
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-6 px-1 scrollbar-hide snap-x snap-mandatory"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {products.map((p) => (
          <div key={p.id} className="min-w-[152px] sm:min-w-[210px] md:min-w-[240px] snap-start">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      
      {/* Visual Indicator of more items */}
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white/80 to-transparent pointer-events-none group-hover:opacity-0 transition-opacity" />
    </div>
  );
}
