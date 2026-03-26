"use client";

/**
 * useOfflineSync — React hook for stale-while-revalidate offline data.
 * Returns cached data immediately, then silently updates from network.
 * Perfect for low-internet environments.
 */

import { useEffect, useState, useCallback } from "react";
import {
  cacheProducts,
  getCachedProducts,
  cacheCategories,
  getCachedCategories,
  type CachedProduct,
  type CachedCategory,
} from "@/lib/dexieDb";

export function useOfflineProducts() {
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      // 1. Show cached data instantly
      const cached = await getCachedProducts();
      if (cached.length > 0) {
        setProducts(cached);
        setLoading(false);
      }

      // 2. Silently fetch fresh data from network
      const res = await fetch("/api/products?limit=50");
      if (res.ok) {
        const data = await res.json();
        const fresh = data.products || [];
        setProducts(fresh);
        // 3. Update cache in background
        await cacheProducts(fresh);
      }
    } catch {
      // Network failed — cached data is still shown
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Listen for online events to refresh
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [refresh]);

  return { products, loading, refresh };
}

export function useOfflineCategories() {
  const [categories, setCategories] = useState<CachedCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const cached = await getCachedCategories();
      if (cached.length > 0) {
        setCategories(cached);
        setLoading(false);
      }

      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = await res.json();
        const fresh = data.categories || [];
        setCategories(fresh);
        await cacheCategories(fresh);
      }
    } catch {
      // offline fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [refresh]);

  return { categories, loading, refresh };
}
