"use client";

import { useProductView } from "@/hooks/useAnalytics";

export function ViewTracker({ productId }: { productId: string }) {
  useProductView(productId);
  return null; // renders nothing
}
