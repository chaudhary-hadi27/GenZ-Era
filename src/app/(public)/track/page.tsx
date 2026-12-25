import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { getOrderByIdOrNumber, getOrdersByPhone } from "@/lib/db/queries";
import { OrderStatusTimeline } from "@/components/public/OrderStatusTimeline";
import { formatDate, formatPrice } from "@/lib/utils";
import { getClientIp, trackRateLimiter } from "@/lib/rate-limit";

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{ id?: string; phone?: string }>;
}

export default async function TrackOrderPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const trackingId = params?.id?.trim();
  const phone = params?.phone?.trim();

  let order: Awaited<ReturnType<typeof getOrderByIdOrNumber>> = null;
  let phoneOrders: Awaited<ReturnType<typeof getOrdersByPhone>> = [];
  let errorMsg = "";

  if (trackingId || phone) {
    const ip = getClientIp(await headers());
    const limit = trackRateLimiter.check(ip);
    if (!limit.allowed) {
      errorMsg = "Too many tracking attempts. Please wait a few minutes before trying again.";
    } else if (trackingId) {
      order = await getOrderByIdOrNumber(trackingId, phone);
      if (!order) {
        errorMsg = "Order not found. Please double-check your Order Number or Phone Number.";
      }
    } else if (phone) {
      phoneOrders = await getOrdersByPhone(phone);
      if (phoneOrders.length === 1) {
        order = await getOrderByIdOrNumber(phoneOrders[0].orderNumber, phone);
      } else if (phoneOrders.length === 0) {
        errorMsg = "No orders found for this phone number.";
      }
    }
  }

  const getCourierName = (num: string) => {
    if (num.startsWith("LP")) return "Leopards Courier";
    if (num.startsWith("TCS")) return "TCS Express";
    if (num.startsWith("M&P")) return "M&P Courier";
    return "Call Courier / Pakistan Post";
  };

  return (
    <div className="container-pad py-12 sm:py-16 max-w-3xl mx-auto">
      <div className="text-center mb-8 sm:mb-10">
        <h1 className="font-display font-black text-3xl sm:text-4xl text-brand uppercase tracking-tight">
          Track Your Order
        </h1>
        <p className="text-muted text-sm mt-2">
          Enter your Order Number to open it directly, or your Phone Number to view all your orders.
        </p>
      </div>

      {!order && phoneOrders.length === 0 && (
        <div className="card max-w-md mx-auto p-6 md:p-8 space-y-6">
          <form action="/track" method="GET" className="space-y-4">
            <div>
              <label className="label text-xs font-bold text-muted-fg uppercase tracking-wider mb-1.5 block">
                Order Number or ID (Optional if using Phone)
              </label>
              <input
                type="text"
                name="id"
                defaultValue={trackingId || ""}
                placeholder="e.g. ORD-0001"
                className="input w-full py-3 px-4 bg-surface border border-border text-center font-mono text-base tracking-widest uppercase rounded-2xl"
              />
            </div>

            <div className="flex items-center gap-3 text-[11px] font-bold text-muted uppercase">
              <div className="flex-1 h-px bg-border" />
              <span>AND / OR</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <div>
              <label className="label text-xs font-bold text-muted-fg uppercase tracking-wider mb-1.5 block">
                Phone Number (Shows all your orders)
              </label>
              <input
                type="tel"
                name="phone"
                defaultValue={phone || ""}
                placeholder="e.g. 03001234567"
                className="input w-full py-3 px-4 bg-surface border border-border text-center font-mono text-base tracking-wider rounded-2xl"
              />
            </div>

            {errorMsg && (
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-danger text-center bg-danger/5 border border-danger/15 p-3 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary w-full py-3.5 font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              Track Status
            </button>
          </form>

          <div className="border-t border-border/60 pt-5 text-center">
            <p className="text-xs text-muted">
              Logged in? Check all your orders in your{" "}
              <Link href="/orders" className="text-accent font-bold hover:underline">
                Account Dashboard
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {/* Multiple orders found for Phone Number */}
      {!order && phoneOrders.length > 1 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg text-brand">
                Orders for {phone} ({phoneOrders.length})
              </h2>
              <p className="text-xs text-muted">Click any order to view full tracking details.</p>
            </div>
            <Link href="/track" className="btn-secondary text-xs px-3 py-1.5">
              New Search
            </Link>
          </div>

          <div className="space-y-3">
            {phoneOrders.map((o) => (
              <Link
                key={o.id}
                href={`/track?id=${encodeURIComponent(o.orderNumber)}&phone=${encodeURIComponent(phone || "")}`}
                className="card p-4 flex items-center justify-between gap-4 hover:border-accent/60 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-brand group-hover:text-accent">
                      #{o.orderNumber}
                    </span>
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-glass border border-border text-text">
                      {o.status}
                    </span>
                  </div>
                  <div className="text-xs text-muted mt-1">
                    {formatDate(o.createdAt)} · {o.paymentMethod.replace(/_/g, " ")}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-display font-bold text-base text-brand">
                    {formatPrice(o.totalInPaisa)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Single Order Tracking View */}
      {order && (
        <div className="space-y-6">
          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-accent uppercase tracking-wider mb-1">
                Order Verified
              </div>
              <h2 className="font-display font-extrabold text-2xl text-brand">
                Order #{order.orderNumber}
              </h2>
              <p className="text-xs text-muted mt-1">
                Placed on {new Date(order.createdAt).toLocaleDateString()} at{" "}
                {new Date(order.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted mb-0.5">Total Amount</div>
              <div className="font-display font-black text-2xl text-brand">
                {formatPrice(order.totalInPaisa)}
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-glass border border-border mt-1.5 inline-block capitalize">
                {order.paymentMethod.replace("_", " ")}
              </span>
            </div>
          </div>

          <div className="card space-y-6">
            <h3 className="font-bold text-sm text-brand uppercase tracking-wider">
              Live Delivery Status
            </h3>

            <OrderStatusTimeline
              status={order.status}
              createdAt={order.createdAt}
              shippedAt={order.shippedAt}
              deliveredAt={order.deliveredAt}
            />

            <div className="p-4 bg-surface rounded-2xl border border-border/80 text-xs font-semibold leading-relaxed text-text">
              {order.status === "pending" && (
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p>
                    <strong>Awaiting confirmation:</strong> We have received your order and are verifying payment details.
                  </p>
                </div>
              )}
              {order.status === "confirmed" && (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <p>
                    <strong>Confirmed:</strong> Your order is confirmed and queued for packing.
                  </p>
                </div>
              )}
              {order.status === "processing" && (
                <div className="flex items-start gap-3">
                  <Package className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                  <p>
                    <strong>Processing:</strong> We are packing your items and scheduling courier pickup.
                  </p>
                </div>
              )}
              {order.status === "shipped" && (
                <div className="flex items-start gap-3">
                  <Truck className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <p>
                    <strong>In Transit:</strong> Your package has been handed over to the courier.
                  </p>
                </div>
              )}
              {order.status === "delivered" && (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <p>
                    <strong>Delivered:</strong> Your package was delivered to your shipping address.
                  </p>
                </div>
              )}
              {order.status === "cancelled" && (
                <div className="flex items-start gap-3 text-danger">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    <strong>Cancelled:</strong> This order has been cancelled. Reach out to support if you need help.
                  </p>
                </div>
              )}
            </div>

            {order.trackingNumber && order.status !== "cancelled" && (
              <div className="p-4 bg-accent/5 border border-accent/20 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <div className="text-[10px] font-bold text-accent uppercase tracking-wider">
                    Logistics Information
                  </div>
                  <div className="text-sm font-bold text-brand mt-0.5">
                    {getCourierName(order.trackingNumber)}
                  </div>
                  <div className="text-xs font-mono font-medium text-muted mt-0.5">
                    Waybill: {order.trackingNumber}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card space-y-4">
            <h3 className="font-bold text-sm text-brand uppercase tracking-wider">
              Items Purchased
            </h3>
            <div className="grid gap-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex gap-4 p-3 bg-glass rounded-xl border border-border">
                  <div className="w-14 h-14 rounded-lg bg-surface overflow-hidden border border-border shrink-0 relative">
                    {item.productImage ? (
                      <Image
                        src={item.productImage}
                        alt={item.productName || "Product"}
                        fill
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-xs text-muted">
                        No IMG
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-text truncate">
                      {item.productName}
                    </p>
                    {item.variantSelections &&
                      Object.keys(item.variantSelections).length > 0 && (
                        <p className="text-[10px] text-muted mt-0.5">
                          {Object.entries(item.variantSelections)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(", ")}
                        </p>
                      )}
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs font-bold text-accent">
                        {formatPrice(item.unitPriceInPaisa)}
                      </p>
                      <p className="text-[10px] font-bold bg-surface px-2 py-0.5 rounded border border-border">
                        Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-2">
            {phone && (
              <Link
                href={`/track?phone=${encodeURIComponent(phone)}`}
                className="text-xs font-bold text-accent hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to all orders for {phone}
              </Link>
            )}
            <Link
              href="/track"
              className="text-xs font-bold text-muted hover:text-brand transition-colors"
            >
              Track Another Order
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
