"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { OrderStatusTimeline } from "./OrderStatusTimeline";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

interface OrderDetailClientProps {
  order: any;
}

export function OrderDetailClient({ order }: OrderDetailClientProps) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleCancel() {
    if (!confirm("Are you sure you want to cancel this order? This cannot be undone.")) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (e: any) {
      alert(e.message || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this order from your history? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (e: any) {
      alert(e.message || "Failed to delete order");
    } finally {
      setDeleting(false);
    }
  }

  // Helper to get image URL from item - checks multiple possible locations
  function getItemImage(item: any): string | null {
    // Check direct productImage field
    if (item.productImage && item.productImage !== "") return item.productImage;
    // Check productSnapshot.imageUrl
    if (item.productSnapshot?.imageUrl && item.productSnapshot.imageUrl !== "") return item.productSnapshot.imageUrl;
    // Check snapshot name-based fallback
    return null;
  }

  return (
    <div className="card space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-lg text-main">Order #{order.id.slice(-8).toUpperCase()}</h3>
          <p className="text-sm text-muted">
            Placed on <span suppressHydrationWarning>{new Date(order.createdAt).toLocaleDateString()}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-bold text-lg text-main">{formatPrice(order.totalInPaisa)}</p>
          <div className="flex items-center gap-2 mt-1 justify-end flex-wrap">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-glass border border-border">
              {order.paymentMethod === "cod" ? "Cash on Delivery" : order.paymentMethod?.replace("_", " ")}
            </span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase ${order.status === "delivered" ? "bg-green-100 text-green-700" :
              order.status === "cancelled" ? "bg-red-100 text-red-700" :
                "bg-accent/10 text-accent"
              }`}>
              {order.status}
            </span>
          </div>
        </div>
      </div>

      <div className="py-4 border-t border-b border-border">
        <OrderStatusTimeline
          status={order.status}
          createdAt={order.createdAt}
          shippedAt={order.shippedAt}
          deliveredAt={order.deliveredAt}
        />

        {order.trackingNumber && order.status !== "cancelled" && (
          <div className="mt-6 p-3 bg-glass rounded-xl border border-border flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-sm">
              <span>📦</span>
              <span className="text-muted">Tracking Number:</span>
              <span className="font-mono font-bold">{order.trackingNumber}</span>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(order.trackingNumber)}
              className="text-xs text-accent hover:underline font-semibold"
            >
              Copy
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h4 className="font-bold text-sm text-main">Order Items</h4>
        <div className="grid gap-3">
          {order.items?.map((item: any, i: number) => {
            const imgSrc = getItemImage(item);
            const itemName = item.productName || item.productSnapshot?.name || "Product";
            return (
              <div key={i} className="flex gap-4 p-3 bg-glass rounded-xl border border-border">
                {/* Image container - always show something */}
                <div className="w-16 h-16 rounded-lg bg-surface overflow-hidden border border-border shrink-0 relative flex items-center justify-center">
                  {imgSrc ? (
                    <Image
                      src={imgSrc}
                      alt={itemName}
                      fill
                      className="object-cover"
                      sizes="64px"
                      onError={(e) => {
                        // Hide broken image, show fallback
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : null}
                  {/* Fallback always rendered, hidden when image loads */}
                  <span className={`text-2xl ${imgSrc ? "opacity-0 absolute" : "opacity-100"}`}>📦</span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-text truncate">{itemName}</p>
                  {item.variantSelections && Object.keys(item.variantSelections).length > 0 && (
                    <p className="text-xs text-muted mt-0.5">
                      {Object.entries(item.variantSelections)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(", ")}
                    </p>
                  )}
                  {/* Also check productSnapshot.selectedVariants */}
                  {!item.variantSelections && item.productSnapshot?.selectedVariants &&
                    Object.keys(item.productSnapshot.selectedVariants).length > 0 && (
                      <p className="text-xs text-muted mt-0.5">
                        {Object.entries(item.productSnapshot.selectedVariants)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(", ")}
                      </p>
                    )}
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-sm font-bold text-accent">{formatPrice(item.unitPriceInPaisa)}</p>
                    <p className="text-xs font-semibold bg-surface px-2 py-0.5 rounded-md border border-border">
                      Qty: {item.quantity}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {order.status === "pending" && (
        <div className="mt-2 flex justify-end">
          <Button
            variant="secondary"
            onClick={handleCancel}
            disabled={cancelling}
            loading={cancelling}
            className="text-red-500 border-red-200 hover:bg-red-50"
          >
            Cancel Order
          </Button>
        </div>
      )}

      {(order.status === "delivered" || order.status === "cancelled") && (
        <div className="mt-2 flex justify-end">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-xs text-muted hover:text-red-500 font-semibold transition-colors flex items-center gap-1.5"
          >
            {deleting ? "Deleting..." : "🗑️ Remove from history"}
          </button>
        </div>
      )}
    </div>
  );
}