import { NextResponse } from "next/server";

export interface RateLimitOptions {
  windowMs: number;
  max: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
}

export function getClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anon";
}

export function createRateLimiter({ windowMs, max }: RateLimitOptions) {
  const store = new Map<string, { count: number; resetAt: number }>();

  function pruneExpired(now: number) {
    if (store.size < 1000) return;
    for (const [k, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(k);
      }
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      pruneExpired(now);
      const entry = store.get(key);

      if (!entry || entry.resetAt <= now) {
        const resetAt = now + windowMs;
        store.set(key, { count: 1, resetAt });
        return {
          allowed: true,
          remaining: Math.max(0, max - 1),
          resetAt,
          retryAfterSec: Math.ceil(windowMs / 1000),
        };
      }

      if (entry.count >= max) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: entry.resetAt,
          retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
        };
      }

      entry.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, max - entry.count),
        resetAt: entry.resetAt,
        retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    },
    reset() {
      store.clear();
    },
  };
}

export function rateLimitResponse(retryAfterSec: number) {
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}

// Shared limiters per endpoint category (in-memory per server instance)
export const authRateLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10 });
export const registerRateLimiter = createRateLimiter({ windowMs: 60 * 60_000, max: 5 });
export const formRateLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 15 });
export const aiRateLimiter = createRateLimiter({ windowMs: 60_000, max: 10 });
export const trackRateLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 20 });
export const uploadRateLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10 });
