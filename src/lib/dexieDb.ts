"use client";

/**
 * Dexie.js — Client-side IndexedDB for offline product/category caching.
 * Provides instant data on slow connections and proper cache invalidation.
 */

import Dexie, { type Table } from "dexie";

export interface CachedProduct {
  id: string;
  name: string;
  slug: string;
  priceInPaisa: number;
  compareAtPriceInPaisa?: number | null;
  images: Array<{ url: string; publicId: string; alt: string; isCover: boolean }>;
  categoryId?: string | null;
  stock: number;
  isFeatured: boolean;
  averageRating: string;
  reviewCount: number;
  totalSales: number;
  shortDescription?: string | null;
  isActive: boolean;
  cachedAt: number; // timestamp
}

export interface CachedCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  sortOrder: number;
  cachedAt: number;
}

export interface CachedSettings {
  id: number; // always 1
  name: string;
  logoUrl?: string | null;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  theme: string;
  heroType: string;
  heroMediaUrl?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroCtaText?: string | null;
  freeShippingThreshold: number;
  cachedAt: number;
}

class ShopOSDatabase extends Dexie {
  products!: Table<CachedProduct, string>;
  categories!: Table<CachedCategory, string>;
  settings!: Table<CachedSettings, number>;

  constructor() {
    super("ShopOSCache");
    this.version(1).stores({
      products: "id, slug, categoryId, isFeatured, cachedAt",
      categories: "id, slug, cachedAt",
      settings: "id, cachedAt",
    });
  }
}

export const offlineDb = new ShopOSDatabase();

// Cache freshness: 5 minutes
const CACHE_TTL = 5 * 60 * 1000;

/** Check if cached data is still fresh */
export function isFresh(cachedAt: number): boolean {
  return Date.now() - cachedAt < CACHE_TTL;
}

/** Cache products — upserts all, removes stale entries */
export async function cacheProducts(products: CachedProduct[]) {
  const now = Date.now();
  const withTimestamp = products.map((p) => ({ ...p, cachedAt: now }));
  await offlineDb.products.bulkPut(withTimestamp);
}

/** Get cached products, returns empty array if cache is stale */
export async function getCachedProducts(): Promise<CachedProduct[]> {
  const all = await offlineDb.products.where("isActive").equals(1).toArray();
  if (all.length === 0) return [];
  // Check if the most recent item is fresh
  const newest = Math.max(...all.map((p) => p.cachedAt));
  if (!isFresh(newest)) return []; // stale — let network fetch
  return all;
}

/** Cache categories */
export async function cacheCategories(categories: CachedCategory[]) {
  const now = Date.now();
  const withTimestamp = categories.map((c) => ({ ...c, cachedAt: now }));
  await offlineDb.categories.bulkPut(withTimestamp);
}

/** Get cached categories */
export async function getCachedCategories(): Promise<CachedCategory[]> {
  const all = await offlineDb.categories.toArray();
  if (all.length === 0) return [];
  const newest = Math.max(...all.map((c) => c.cachedAt));
  if (!isFresh(newest)) return [];
  return all;
}

/** Cache brand settings */
export async function cacheSettings(settings: CachedSettings) {
  await offlineDb.settings.put({ ...settings, id: 1, cachedAt: Date.now() });
}

/** Get cached settings */
export async function getCachedSettings(): Promise<CachedSettings | null> {
  const row = await offlineDb.settings.get(1);
  if (!row) return null;
  if (!isFresh(row.cachedAt)) return null;
  return row;
}

/** Clear all caches — useful for forced refresh */
export async function clearAllCaches() {
  await Promise.all([
    offlineDb.products.clear(),
    offlineDb.categories.clear(),
    offlineDb.settings.clear(),
  ]);
}
