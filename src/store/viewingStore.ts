"use client";

import { create } from "zustand";
import { getViewingCount } from "@/lib/utils";

interface ViewingState {
  /** productId → current live count */
  counts: Record<string, number>;
  /** productId → base count (from getViewingCount) */
  bases: Record<string, number>;
  /** Whether the global fluctuation interval is running */
  _intervalStarted: boolean;
  /** Register a product and get its initial count */
  trackProduct: (productId: string) => void;
  /** Get the live count for a single product */
  getCount: (productId: string) => number;
  /** Get sum of live counts for multiple products (for cart) */
  getCartTotal: (productIds: string[]) => number;
  /** Start the global fluctuation timer (called once) */
  _startFluctuation: () => void;
}

export const useViewingStore = create<ViewingState>((set, get) => ({
  counts: {},
  bases: {},
  _intervalStarted: false,

  trackProduct: (productId: string) => {
    const state = get();
    if (state.counts[productId] !== undefined) return; // Already tracked

    const base = getViewingCount(productId);
    set((s) => ({
      counts: { ...s.counts, [productId]: base },
      bases: { ...s.bases, [productId]: base },
    }));

    // Start the global interval on first product tracked
    if (!state._intervalStarted) {
      get()._startFluctuation();
    }
  },

  getCount: (productId: string) => {
    const state = get();
    if (state.counts[productId] === undefined) {
      // Auto-track if not yet registered
      get().trackProduct(productId);
      return get().counts[productId] ?? 0;
    }
    return state.counts[productId];
  },

  getCartTotal: (productIds: string[]) => {
    const state = get();
    let total = 0;
    for (const id of productIds) {
      if (state.counts[id] === undefined) {
        get().trackProduct(id);
      }
      total += get().counts[id] ?? 0;
    }
    return total;
  },

  _startFluctuation: () => {
    set({ _intervalStarted: true });

    const tick = () => {
      set((s) => {
        const newCounts = { ...s.counts };
        for (const id of Object.keys(newCounts)) {
          const base = s.bases[id] ?? newCounts[id];
          // Random change: -3 to +3 (never 0)
          let change = Math.floor(Math.random() * 7) - 3;
          if (change === 0) change = Math.random() > 0.5 ? 1 : -1;

          let next = newCounts[id] + change;
          // Clamp within ±10 of the base, but never below 1
          const min = Math.max(1, base - 10);
          const max = base + 10;
          if (next < min) next = min;
          if (next > max) next = max;
          newCounts[id] = next;
        }
        return { counts: newCounts };
      });

      // Schedule next tick with random delay (5-8 seconds)
      const delay = 5000 + Math.random() * 3000;
      setTimeout(tick, delay);
    };

    // First tick after 5-8 seconds
    const initialDelay = 5000 + Math.random() * 3000;
    setTimeout(tick, initialDelay);
  },
}));
