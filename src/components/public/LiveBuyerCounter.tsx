"use client";

import { useEffect, useState } from "react";
import { useViewingStore } from "@/store/viewingStore";

interface LiveBuyerCounterProps {
  /** Show viewing count for a single product */
  productId?: string;
  /** Show sum of viewing counts for multiple products (cart mode) */
  productIds?: string[];
  compact?: boolean;
  className?: string;
}

export function LiveBuyerCounter({
  productId,
  productIds,
  compact = false,
  className = "",
}: LiveBuyerCounterProps) {
  const store = useViewingStore();
  const [display, setDisplay] = useState(0);
  const uniqueIdsKey = productIds ? Array.from(new Set(productIds)).join(",") : "";

  // Register product(s) with the store on mount
  useEffect(() => {
    if (productId) {
      store.trackProduct(productId);
    }
    if (uniqueIdsKey) {
      uniqueIdsKey.split(",").forEach((id) => store.trackProduct(id));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, uniqueIdsKey]);

  // Subscribe to store changes and compute the display value
  useEffect(() => {
    const uniqueIds = uniqueIdsKey ? uniqueIdsKey.split(",") : [];
    const update = () => {
      const state = useViewingStore.getState();
      if (uniqueIds.length > 0) {
        // Cart mode: sum all unique product counts
        setDisplay(uniqueIds.reduce((sum, id) => sum + (state.counts[id] ?? 0), 0));
      } else if (productId) {
        // Single product mode
        setDisplay(state.counts[productId] ?? 0);
      } else {
        setDisplay(0);
      }
    };

    update(); // Initial

    // Re-check every second to pick up store fluctuations smoothly
    const poll = setInterval(update, 1000);
    return () => clearInterval(poll);
  }, [productId, uniqueIdsKey]);

  if (display === 0) return null;

  return (
    <div
      className={`inline-flex items-center bg-red-50/60 border border-red-200/70 max-w-fit ${
        compact ? "gap-1.5 px-2 py-0.5 rounded" : "gap-2 px-3 py-1.5 rounded-lg"
      } ${className}`}
    >
      <span
        className={`inline-block rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)] ${
          compact ? "w-1.5 h-1.5" : "w-2 h-2"
        }`}
      />
      <span
        className={`font-bold text-red-700 whitespace-nowrap ${
          compact ? "text-[10px]" : "text-xs"
        }`}
      >
        🔥 {display} viewing now
      </span>
    </div>
  );
}
