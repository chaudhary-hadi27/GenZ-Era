import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Package, Receipt } from "lucide-react";
import { getOrderWithItems } from "@/lib/db/queries";
import { formatDate, formatPrice } from "@/lib/utils";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { AdminOrderStatusUpdate } from "@/components/admin/AdminOrderStatusUpdate";
import { OrderDeleteButton } from "@/components/admin/OrderDeleteButton";
import { OrderPaymentToggle } from "@/components/admin/OrderPaymentToggle";
import { ExportPDFButton } from "@/components/admin/RecordsControls";
import { LocalFullscreenWrapper } from "@/components/admin/ui/FullscreenSection";

export const revalidate = 0;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderWithItems(id);
  if (!order) notFound();

  const addr = order.shippingAddress as {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    province?: string;
  } | null;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-2 text-xs font-semibold text-muted">
        <Link
          href="/admin/records"
          className="inline-flex items-center gap-1.5 hover:text-brand transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Orders</span>
        </Link>
      </div>

      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${formatDate(order.createdAt)} · Source: ${order.source}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <OrderPaymentToggle orderId={order.id} initialPaid={order.isPaid} size="md" />
            <ExportPDFButton />
            <OrderDeleteButton orderId={order.id} />
          </div>
        }
      />

      <LocalFullscreenWrapper title="Order">
        <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-6">
          {/* Items Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-brand">
                <Package className="w-4 h-4 text-accent" />
                <span>Order Items ({order.items.length})</span>
              </div>
              <span className="font-display font-bold text-base text-brand">
                {formatPrice(order.totalInPaisa)}
              </span>
            </div>

            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="p-4 flex items-center gap-4">
                  <div className="relative w-14 h-14 rounded-xl bg-glass border border-border overflow-hidden shrink-0">
                    {item.productImage ? (
                      <Image
                        src={item.productImage}
                        alt={item.productName || "Product"}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-text truncate">
                      {item.productName || "Product"}
                    </div>
                    {item.variantSelections &&
                      Object.keys(item.variantSelections).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {Object.entries(item.variantSelections).map(([k, v]) => (
                            <span
                              key={k}
                              className="text-[11px] px-2 py-0.5 rounded-full bg-glass border border-border text-muted"
                            >
                              {k}: {v}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <div className="font-bold text-text">
                      {formatPrice(item.unitPriceInPaisa)} × {item.quantity}
                    </div>
                    <div className="font-display font-bold text-sm text-brand mt-0.5">
                      {formatPrice(item.totalInPaisa)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="p-5 bg-glass border-t border-border space-y-2 text-xs">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-text">
                  {formatPrice(order.subtotalInPaisa)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Delivery Fee</span>
                <span className="font-semibold text-text">
                  {order.shippingFeeInPaisa > 0
                    ? formatPrice(order.shippingFeeInPaisa)
                    : "FREE"}
                </span>
              </div>
              {order.discountInPaisa > 0 && (
                <div className="flex justify-between text-success font-semibold">
                  <span>
                    Discount {order.couponCode ? `(${order.couponCode})` : ""}
                  </span>
                  <span>- {formatPrice(order.discountInPaisa)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-border text-sm font-bold text-brand">
                <span>Total</span>
                <span className="font-display text-lg">{formatPrice(order.totalInPaisa)}</span>
              </div>
            </div>
          </div>

          {/* Payment Receipt */}
          {order.paymentReceiptUrl && (
            <div className="card space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-brand">
                  <Receipt className="w-4 h-4 text-accent" />
                  <span>Payment Receipt ({order.paymentMethod.replace(/_/g, " ")})</span>
                </div>
                <a
                  href={order.paymentReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
                >
                  <span>Open Original</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="rounded-xl overflow-hidden border border-border bg-glass">
                <img
                  src={order.paymentReceiptUrl}
                  alt="Payment receipt"
                  loading="lazy"
                  className="w-full max-h-[420px] object-contain"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Status & Customer */}
        <div className="space-y-6">
          <div className="card space-y-3">
            <h2 className="font-bold text-sm text-brand">Order Status &amp; Tracking</h2>
            <AdminOrderStatusUpdate
              orderId={order.id}
              currentStatus={order.status}
              currentTracking={order.trackingNumber}
            />
            {order.trackingNumber && (
              <div className="text-xs text-muted pt-1">
                Tracking #: <span className="font-mono font-bold text-text">{order.trackingNumber}</span>
              </div>
            )}
          </div>

          <div className="card space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-brand">
              <MapPin className="w-4 h-4 text-accent" />
              <span>Customer &amp; Shipping</span>
            </div>
            <div className="font-bold text-sm text-text">{addr?.name || "N/A"}</div>
            {addr?.phone && <div className="font-mono text-muted">{addr.phone}</div>}
            <div className="text-muted leading-relaxed">
              {[addr?.address, addr?.city, addr?.province].filter(Boolean).join(", ")}
            </div>
            <div className="pt-2 border-t border-border flex justify-between">
              <span className="text-muted">Payment Method</span>
              <span className="font-semibold capitalize">
                {order.paymentMethod.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {(order.notes || order.adminNotes) && (
            <div className="card space-y-2 text-xs">
              <h2 className="font-bold text-sm text-brand">Notes</h2>
              {order.notes && <p className="text-muted">Customer: {order.notes}</p>}
              {order.adminNotes && <p className="text-muted">Admin: {order.adminNotes}</p>}
            </div>
          )}
        </div>
      </div>
      </LocalFullscreenWrapper>
    </div>
  );
}
