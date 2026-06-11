"use client";

import { useEffect, useState } from "react";
import { useViewingStore } from "@/store/viewingStore";

interface LiveBuyerCounterProps {
  /** Show viewing count for a single product */
  productId?: string;
  /** Show sum of viewing counts for multiple products (cart mode) */
  productIds?: string[];
  className?: string;
}

export function LiveBuyerCounter({ productId, productIds, className }: LiveBuyerCounterProps) {
  const store = useViewingStore();
  const [display, setDisplay] = useState(0);

  // Register product(s) with the store on mount
  useEffect(() => {
    if (productId) {
      store.trackProduct(productId);
    }
    if (productIds) {
      productIds.forEach((id) => store.trackProduct(id));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, JSON.stringify(productIds)]);

  // Subscribe to store changes and compute the display value
  useEffect(() => {
    const update = () => {
      const state = useViewingStore.getState();
      if (productIds && productIds.length > 0) {
        // Cart mode: sum all product counts
        setDisplay(productIds.reduce((sum, id) => sum + (state.counts[id] ?? 0), 0));
      } else if (productId) {
        // Single product mode
        setDisplay(state.counts[productId] ?? 0);
      }
    };

    update(); // Initial

    // Re-check every second to pick up store fluctuations smoothly
    const poll = setInterval(update, 1000);
    return () => clearInterval(poll);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, JSON.stringify(productIds)]);

  if (display === 0) return null;

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 bg-red-50/50 border border-red-100 rounded-lg max-w-fit ${className}`}>
      <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
      <span className="text-xs font-bold text-red-700 whitespace-nowrap">
        🔥 {display} viewing now
      </span>
    </div>
  );
}
