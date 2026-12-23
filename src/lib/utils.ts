import { type ClassValue, clsx } from "clsx";

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  // Simple merge without tailwind-merge to avoid extra dependency
  return clsx(inputs);
}

/** Convert paisa → readable Rs string: 780000 → "7,800" */
export function paisaToRs(paisa: number): string {
  return (paisa / 100).toLocaleString("en-PK");
}

/** Rs → paisa: 7800 → 780000 */
export function rsToPaisa(rs: number): number {
  return Math.round(rs * 100);
}

/** Format paisa to Rs. display */
export function formatPrice(paisa: number): string {
  return `Rs. ${paisaToRs(paisa)}`;
}

/** Calculate discount percentage */
export function discountPercent(original: number, sale: number): number {
  if (!original || original <= sale) return 0;
  return Math.round(((original - sale) / original) * 100);
}

/** Truncate text */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + "…";
}

/** Generate a URL-safe slug */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Format date in Pakistani locale */
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Get cover image from product images array */
export function getCoverImage(
  images: Array<{ url: string; isCover: boolean }> | null | undefined
): string {
  if (!images || images.length === 0) return "/images/placeholder.webp";
  return images.find((i) => i.isCover)?.url ?? images[0]?.url ?? "/images/placeholder.webp";
}

/** Clamp a value between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Debounce function */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/** Hash a string (for IP anonymization) */
export async function hashString(str: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(str)
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16); // only first 16 chars — enough for dedup, not reversible
}

/** Generate a nanoid-style short ID (no dependency) */
export function shortId(len = 8): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(len)))
    .map((b) => chars[b % chars.length])
    .join("");
}

/** 
 * Generate a weighted random viewing count for social proof.
 * Distribution:
 * - 50-100: 70% (Mostly)
 * - 101-1000: 20% (Medium)
 * - 0-49: 10% (Rarely)
 * Seeded by ID so same product = same base number per session.
 */
export function getViewingCount(id: string): number {
  // Simple deterministic hash from string ID
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  const absHash = Math.abs(hash);
  const rand = (absHash % 100) + 1; // 1 to 100

  if (rand <= 70) {
    // Mostly: 50 to 100
    return (absHash % 51) + 50;
  } else if (rand <= 90) {
    // Medium: 101 to 1000
    const specials = [200, 400, 800, 250, 500, 750, 350, 600];
    if (absHash % 4 === 0) {
      return specials[absHash % specials.length];
    }
    return (absHash % 900) + 101;
  } else {
    // Rarely: 10 to 49 (never show 0 — too suspicious)
    return (absHash % 40) + 10;
  }
}
