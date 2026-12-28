"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { CartTrustBoxes } from "@/components/public/CartTrustBoxes";
import { LiveBuyerCounter } from "@/components/public/LiveBuyerCounter";

interface CartDrawerProps {
  freeShippingThreshold: number; // paisa
  deliveryFeePaisa?: number; // paisa
}

export function CartDrawer({ freeShippingThreshold, deliveryFeePaisa = 0 }: CartDrawerProps) {
  const { isCartOpen, closeCart } = useUIStore();
  const {
    items,
    updateQuantity,
    removeItem,
    getSubtotalPaisa,
    getTotalPaisa,
    couponCode,
    couponDiscountPaisa,
    setCoupon,
    removeCoupon,
  } = useCartStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponMsg, setCouponMsg] = useState("");

  const subtotal = getSubtotalPaisa();
  const total = getTotalPaisa();
  const isStorewideFree = deliveryFeePaisa === 0 || freeShippingThreshold <= 0;
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const freeShipProgress =
    isStorewideFree ? 100 : Math.min(100, (subtotal / freeShippingThreshold) * 100);
  const hasFreeShipping = isStorewideFree || subtotal >= freeShippingThreshold;

  async function applyCoupon() {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError("");
    setCouponMsg("");
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), orderTotalRs: subtotal / 100 }),
      });
      const data = await res.json();
      if (data.valid) {
        setCoupon(data.code, Math.round(data.discountRs * 100));
        setCouponMsg(data.message);
        setCouponInput("");
      } else {
        setCouponError(data.error ?? "Invalid coupon");
      }
    } catch {
      setCouponError("Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  }

  if (!isCartOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 overlay animate-fade-in"
        onClick={closeCart}
      />

      {/* Drawer */}
      <aside className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-surface shadow-2xl flex flex-col animate-slide-in-r">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-brand">Your Cart</h2>
            <p className="text-xs text-muted mt-0.5">
              {items.length === 0 ? "Empty" : `${items.length} item${items.length > 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {items.length > 0 && (
              <LiveBuyerCounter productIds={items.map((i) => i.productId)} compact />
            )}
            <button
              onClick={closeCart}
              aria-label="Close cart"
              className="w-9 h-9 rounded-xl border border-border flex items-center justify-center text-muted hover:text-text transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Free Shipping Progress — psychological: loss aversion */}
        <div className="px-5 py-3 bg-surface border-b border-border shrink-0">
          <div className="mb-2">
            <CartTrustBoxes productIds={items.map((i) => i.productId)} />
          </div>
          {hasFreeShipping ? (
            <p className="text-xs font-bold text-success flex items-center gap-1.5">
              {isStorewideFree
                ? "FREE Delivery Storewide — Zero shipping fee on your order!"
                : "You've unlocked FREE DELIVERY on this order!"}
            </p>
          ) : (
            <>
              <p className="text-xs text-muted mb-2">
                Add{" "}
                <span className="font-bold text-accent">
                  {formatPrice(remaining)}
                </span>{" "}
                more to unlock <span className="font-semibold text-text">FREE Delivery</span>{" "}
                (Save {formatPrice(deliveryFeePaisa)})
              </p>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${freeShipProgress}%` }}
                />
              </div>
            </>
          )}
        </div>

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <span className="text-5xl mb-4">🛒</span>
              <p className="font-semibold text-text mb-1">Your cart is empty</p>
              <p className="text-sm text-muted mb-6">
                Discover our products and add your favourites
              </p>
              <Button onClick={closeCart} variant="primary" size="md">
                <Link href="/products">Shop Now →</Link>
              </Button>
            </div>
          ) : (
            items.map((item) => {
              const key = `${item.productId}-${JSON.stringify(item.selectedVariants)}`;
              return (
                <div key={key} className="flex gap-3">
                  {/* Image */}
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0 rounded-xl overflow-hidden bg-surface border border-border"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 64px, 72px"
                    />
                  </Link>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="text-sm font-semibold text-text line-clamp-1 hover:text-accent transition-colors"
                    >
                      {item.name}
                    </Link>

                    {/* Variants */}
                    {Object.keys(item.selectedVariants).length > 0 && (
                      <p className="text-[11px] text-muted mt-0.5">
                        {Object.entries(item.selectedVariants)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(" · ")}
                      </p>
                    )}
                    
                    <div className="mt-1">
                      <LiveBuyerCounter productId={item.productId} compact />
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      {/* Qty stepper */}
                      <div className="flex items-center gap-1 border border-border rounded-lg overflow-hidden">
                        <button
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity - 1,
                              item.selectedVariants
                            )
                          }
                          className="w-7 h-7 flex items-center justify-center text-muted hover:bg-surface hover:text-text transition-colors text-sm"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity + 1,
                              item.selectedVariants
                            )
                          }
                          className="w-7 h-7 flex items-center justify-center text-muted hover:bg-surface hover:text-text transition-colors text-sm"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-bold text-sm text-brand">
                        {formatPrice(item.priceInPaisa * item.quantity)}
                      </span>
                    </div>
                  </div>

                  {/* Remove */}
                  <button
                    onClick={() =>
                      removeItem(item.productId, item.selectedVariants)
                    }
                    className="self-start mt-0.5 w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-red-400 transition-colors text-xs"
                    aria-label="Remove"
                  >
                    🗑️
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer — coupon + totals + CTA */}
        {items.length > 0 && (
          <div className="border-t border-border px-5 py-4 space-y-3 shrink-0 bg-surface">
            {/* Coupon */}
            {couponCode ? (
              <div className="flex items-center justify-between bg-success/5 border border-success/20 rounded-xl px-3 py-2">
                <span className="text-xs font-bold text-success">
                  ✓ Coupon <code className="bg-success/10 px-1 rounded">{couponCode}</code> applied — saves {formatPrice(couponDiscountPaisa)}
                </span>
                <button
                  onClick={removeCoupon}
                  className="text-muted hover:text-red-400 text-xs ml-2"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                  placeholder="Coupon code"
                  className="input flex-1 text-sm py-2"
                />
                <Button
                  onClick={applyCoupon}
                  loading={couponLoading}
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                >
                  Apply
                </Button>
              </div>
            )}

            {couponError && (
              <p className="text-xs text-red-500 font-medium">{couponError}</p>
            )}
            {couponMsg && !couponCode && (
              <p className="text-xs text-success font-medium">{couponMsg}</p>
            )}

            {/* Totals */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm text-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {couponDiscountPaisa > 0 && (
                <div className="flex justify-between text-sm text-green-700 font-bold bg-green-50 px-2 py-1.5 rounded-lg border border-green-200 -mx-2">
                  <span>Total Savings</span>
                  <span>{formatPrice(couponDiscountPaisa)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-muted">
                <span>Delivery</span>
                <span className={hasFreeShipping ? "text-success font-semibold" : ""}>
                  {hasFreeShipping ? "FREE 🎉" : "Calculated at checkout"}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base text-brand pt-1 border-t border-border">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {/* Removed the old Urgency trigger here since it's now inside CartTrustBoxes at the top of the cart drawer */}

            {/* CTA */}
            <Link
              href="/cart"
              onClick={closeCart}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-white text-base transition-all hover:-translate-y-0.5"
              style={{
                background: "linear-gradient(135deg, #e94560, #ff6b35)",
                boxShadow: "0 4px 20px rgba(233,69,96,0.35)",
              }}
            >
              🔒 Secure Checkout
            </Link>

            {/* Trust Signals */}
            <div className="flex items-center justify-center gap-3 py-2 border-t border-border mt-3 mb-1">
              <div className="flex items-center gap-1 text-[10px] text-muted font-medium">
                <span className="text-sm">🔒</span> Encrypted
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted font-medium border-l border-border pl-3">
                <span className="text-sm">🛡️</span> Guarantee
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted font-medium border-l border-border pl-3">
                <span className="text-sm">🚚</span> Fast Delivery
              </div>
            </div>

            <button
              onClick={closeCart}
              className="w-full text-center text-sm text-muted hover:text-accent transition-colors py-1"
            >
              ← Continue Shopping
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
