"use client";

import { useState } from "react";
import Link from "next/link";
import { Maximize2 } from "lucide-react";
import { DetailDrawer } from "@/components/admin/ui/DetailDrawer";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { OrderPaymentToggle } from "@/components/admin/OrderPaymentToggle";
import { formatDate, formatPrice } from "@/lib/utils";

interface OrderDetailDrawerProps {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    totalInPaisa: number;
    subtotalInPaisa: number;
    discountInPaisa: number;
    paymentMethod: string;
    isPaid: boolean;
    paymentReceiptUrl: string | null;
    trackingNumber: string | null;
    notes: string | null;
    adminNotes: string | null;
    createdAt: Date | string;
    shippingAddress: {
      name?: string;
      phone?: string;
      address?: string;
      city?: string;
      province?: string;
    } | null;
  };
}

export function OrderDetailDrawerButton({ order }: OrderDetailDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs px-2.5 py-1 rounded-lg border border-border hover:border-accent text-text hover:text-accent transition-colors font-semibold"
      >
        Details
      </button>

      <Link
        href={`/admin/records/${order.id}`}
        title="Open full page"
        aria-label={`Open order ${order.orderNumber} full page`}
        className="p-1.5 rounded-lg border border-border hover:border-accent text-muted hover:text-accent transition-colors"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </Link>

      <DetailDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={`Order ${order.orderNumber}`}
        subtitle={`Placed ${formatDate(order.createdAt)}`}
        footer={
          <Link
            href={`/admin/records/${order.id}`}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 text-xs py-2.5"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Open Full Page View</span>
          </Link>
        }
      >
        <div className="flex items-center justify-between p-3 rounded-xl bg-glass border border-border">
          <div>
            <div className="text-[11px] text-muted uppercase font-bold">Total</div>
            <div className="font-display font-bold text-xl text-brand">
              {formatPrice(order.totalInPaisa)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <OrderPaymentToggle orderId={order.id} initialPaid={order.isPaid} />
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="font-bold text-brand uppercase tracking-wider text-[11px]">
            Customer &amp; Shipping
          </div>
          <div className="p-3 rounded-xl border border-border bg-glass space-y-1">
            <div className="font-semibold text-text">{order.shippingAddress?.name || "N/A"}</div>
            {order.shippingAddress?.phone && (
              <div className="text-muted font-mono">{order.shippingAddress.phone}</div>
            )}
            <div className="text-muted">
              {[
                order.shippingAddress?.address,
                order.shippingAddress?.city,
                order.shippingAddress?.province,
              ]
                .filter(Boolean)
                .join(", ")}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="font-bold text-brand uppercase tracking-wider text-[11px]">
            Payment &amp; Totals
          </div>
          <div className="p-3 rounded-xl border border-border bg-glass space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted">Method</span>
              <span className="font-semibold capitalize">
                {order.paymentMethod.replace(/_/g, " ")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span>{formatPrice(order.subtotalInPaisa)}</span>
            </div>
            {order.discountInPaisa > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount</span>
                <span>-{formatPrice(order.discountInPaisa)}</span>
              </div>
            )}
            {order.trackingNumber && (
              <div className="flex justify-between">
                <span className="text-muted">Tracking #</span>
                <span className="font-mono font-bold">{order.trackingNumber}</span>
              </div>
            )}
          </div>
        </div>

        {order.paymentReceiptUrl && (
          <div className="space-y-1.5 text-xs">
            <div className="font-bold text-brand uppercase tracking-wider text-[11px]">
              Payment Receipt
            </div>
            <a
              href={order.paymentReceiptUrl}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl overflow-hidden border border-border hover:border-accent transition-colors"
            >
              <img
                src={order.paymentReceiptUrl}
                alt="Payment receipt"
                className="w-full max-h-72 object-contain bg-surface"
              />
            </a>
          </div>
        )}

        {(order.notes || order.adminNotes) && (
          <div className="space-y-1.5 text-xs">
            <div className="font-bold text-brand uppercase tracking-wider text-[11px]">Notes</div>
            <div className="p-3 rounded-xl border border-border bg-glass space-y-1 text-muted">
              {order.notes && <p>Customer: {order.notes}</p>}
              {order.adminNotes && <p>Admin: {order.adminNotes}</p>}
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
