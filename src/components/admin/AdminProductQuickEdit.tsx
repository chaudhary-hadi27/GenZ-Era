"use client";

import { formatPrice } from "@/lib/utils";

interface AdminProductQuickEditProps {
  productId: string;
  productName?: string;
  initialPricePaisa: number;
  initialStock: number;
  trackStock?: boolean;
}

export function AdminProductQuickEdit({
  initialPricePaisa,
  initialStock,
  trackStock = false,
}: AdminProductQuickEditProps) {
  return (
    <div className="text-xs whitespace-nowrap">
      <span className="font-bold text-text">{formatPrice(initialPricePaisa)}</span>
      <span className="text-muted mx-1.5">·</span>
      {trackStock ? (
        <span
          className={`font-semibold ${
            initialStock <= 0
              ? "text-danger"
              : initialStock <= 5
              ? "text-amber-600"
              : "text-muted"
          }`}
        >
          Qty: {initialStock}
        </span>
      ) : (
        <span className="text-[11px] font-semibold text-muted">Unlimited</span>
      )}
    </div>
  );
}
