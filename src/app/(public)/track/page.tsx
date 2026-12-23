import { getOrderByIdOrNumber } from "@/lib/db/queries";
import { OrderStatusTimeline } from "@/components/public/OrderStatusTimeline";
import { formatPrice } from "@/lib/utils";
import { getClientIp, trackRateLimiter } from "@/lib/rate-limit";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";

export const revalidate = 0; // always fresh tracking info

interface PageProps {
  searchParams: Promise<{ id?: string; phone?: string }>;
}

export default async function TrackOrderPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const trackingId = params?.id?.trim();
  const phone = params?.phone?.trim();

  let order = null;
  let errorMsg = "";

  if (trackingId || phone) {
    if (!trackingId || !phone) {
      errorMsg = "Please enter both your Order Number and the Phone Number used at checkout.";
    } else {
      const ip = getClientIp(await headers());
      const limit = trackRateLimiter.check(ip);
      if (!limit.allowed) {
        errorMsg = "Too many tracking attempts. Please wait a few minutes before trying again.";
      } else {
        order = await getOrderByIdOrNumber(trackingId, phone);
        if (!order) {
          errorMsg = "Order not found. Please double-check your Order Number and Phone Number.";
        }
      }
    }
  }

  // Choose courier context based on Pakistan logistics
  const getCourierName = (num: string) => {
    if (num.startsWith("LP")) return "Leopards Courier";
    if (num.startsWith("TCS")) return "TCS Express";
    if (num.startsWith("M&P")) return "M&P Courier";
    return "Call Courier / Pakistan Post";
  };

  return (
    <div className="container-pad py-16 max-w-3xl">
      <div className="text-center mb-10">
        <h1 className="font-display font-black text-4xl text-brand uppercase tracking-tight">
          Track Your Order
        </h1>
        <p className="text-muted text-sm mt-2">
          Verify the status, shipment tracking, and items of your purchase in real-time.
        </p>
      </div>

      {!order ? (
        <div className="card max-w-md mx-auto p-6 md:p-8 space-y-6">
          <form action="/track" method="GET" className="space-y-4">
            <div>
              <label className="label text-xs font-bold text-muted-fg uppercase tracking-wider mb-2 block">
                Order Number or UUID
              </label>
              <input
                type="text"
                name="id"
                defaultValue={trackingId || ""}
                placeholder="e.g. ORD-0001"
                className="input w-full py-3 px-4 bg-surface border border-border text-center font-mono text-lg tracking-widest uppercase rounded-2xl"
                required
              />
            </div>

            <div>
              <label className="label text-xs font-bold text-muted-fg uppercase tracking-wider mb-2 block">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                defaultValue={phone || ""}
                placeholder="e.g. 03001234567"
                className="input w-full py-3 px-4 bg-surface border border-border text-center font-mono text-base tracking-wider rounded-2xl"
                required
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-danger text-center bg-danger/5 border border-danger/10 p-3 rounded-xl">
                ⚠️ {errorMsg}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-3.5 font-bold uppercase tracking-wider">
              🔍 Track Status
            </button>
          </form>

          <div className="border-t border-border/60 pt-6 text-center">
            <p className="text-xs text-muted">
              Logged in? You can also check all your order statuses directly in your{" "}
              <Link href="/orders" className="text-accent font-bold hover:underline">
                Account Dashboard
              </Link>
              .
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Order Header */}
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
                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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

          {/* Timeline Tracking */}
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

            {/* Humanized detailed description based on state */}
            <div className="p-4 bg-surface rounded-2xl border border-border/80 text-xs font-semibold leading-relaxed text-text">
              {order.status === "pending" && (
                <div className="flex gap-3">
                  <span className="text-lg">⏳</span>
                  <p>
                    <strong>Awaiting confirmation:</strong> We have successfully received your order. Our team is verifying your payment. Cash on Delivery orders are typically confirmed within 1-2 hours.
                  </p>
                </div>
              )}
              {order.status === "confirmed" && (
                <div className="flex gap-3">
                  <span className="text-lg">✅</span>
                  <p>
                    <strong>Confirmed:</strong> Your order details and payment have been confirmed. It has been queued for warehouse packing.
                  </p>
                </div>
              )}
              {order.status === "processing" && (
                <div className="flex gap-3">
                  <span className="text-lg">📦</span>
                  <p>
                    <strong>Processing:</strong> We are packing your items and scheduling the pickup with our shipping partner.
                  </p>
                </div>
              )}
              {order.status === "shipped" && (
                <div className="flex gap-3">
                  <span className="text-lg">🚚</span>
                  <p>
                    <strong>In Transit:</strong> Your package has been handed over to the courier. You will receive an SMS from the courier provider shortly.
                  </p>
                </div>
              )}
              {order.status === "delivered" && (
                <div className="flex gap-3">
                  <span className="text-lg">🎉</span>
                  <p>
                    <strong>Delivered:</strong> Your package was successfully delivered to your shipping address. Thank you for choosing GenZ Era!
                  </p>
                </div>
              )}
              {order.status === "cancelled" && (
                <div className="flex gap-3 text-danger">
                  <span className="text-lg">❌</span>
                  <p>
                    <strong>Cancelled:</strong> This order has been cancelled and will not be processed further. If this is an error, please reach out to customer support.
                  </p>
                </div>
              )}
            </div>

            {/* Courier details */}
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
                <Link
                  href={`/track?id=${order.id}`}
                  className="btn-secondary text-xs px-4 py-2 font-bold"
                  onClick={(e) => {
                    e.preventDefault();
                    navigator.clipboard.writeText(order.trackingNumber!);
                    alert("Tracking number copied!");
                  }}
                >
                  📋 Copy Waybill
                </Link>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="card space-y-4">
            <h3 className="font-bold text-sm text-brand uppercase tracking-wider">
              Items Purchased
            </h3>
            <div className="grid gap-3">
              {order.items.map((item: any, i: number) => (
                <div key={i} className="flex gap-4 p-3 bg-glass rounded-xl border border-border">
                  <div className="w-14 h-14 rounded-lg bg-surface overflow-hidden border border-border shrink-0 relative">
                    {item.productImage ? (
                      <Image src={item.productImage} alt={item.productName} fill className="object-cover" />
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
                    {item.variantSelections && Object.keys(item.variantSelections).length > 0 && (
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

          {/* Reset Search Button */}
          <div className="text-center pt-4">
            <Link href="/track" className="text-xs font-bold text-muted hover:text-brand transition-colors">
              ← Track Another Order
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
