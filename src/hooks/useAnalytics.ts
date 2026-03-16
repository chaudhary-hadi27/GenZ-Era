"use client";

import { useCallback, useEffect } from "react";

/** Get or create a persistent anonymous session ID */
function getSessionId(): string {
  if (typeof window === "undefined") return "";
  const key = "shopos_sid";
  let sid = localStorage.getItem(key);
  if (!sid) {
    sid = crypto.randomUUID();
    localStorage.setItem(key, sid);
  }
  return sid;
}

/** Detect device type */
function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

type TrackPayload = {
  eventType:
    | "product_view"
    | "category_view"
    | "search"
    | "add_to_cart"
    | "remove_from_cart"
    | "checkout_start"
    | "purchase"
    | "wishlist_add";
  productId?: string;
  categoryId?: string;
  metadata?: Record<string, unknown>;
};

export function useAnalytics() {
  const track = useCallback(async (payload: TrackPayload) => {
    try {
      await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          sessionId: getSessionId(),
          deviceType: getDeviceType(),
        }),
        // Fire and forget — don't block UI
        keepalive: true,
      });
    } catch {
      // Never throw — analytics must not break the app
    }
  }, []);

  return { track };
}

/** Auto-track page view when product id is available */
export function useProductView(productId: string | undefined) {
  const { track } = useAnalytics();

  useEffect(() => {
    if (!productId) return;
    track({ eventType: "product_view", productId });
  }, [productId, track]);
}
