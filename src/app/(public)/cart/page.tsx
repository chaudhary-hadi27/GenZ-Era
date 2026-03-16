"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/cartStore";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { formatPrice } from "@/lib/utils";

const PROVINCES = [
  "Punjab", "Sindh", "KPK", "Balochistan",
  "Islamabad (ICT)", "AJK", "Gilgit-Baltistan",
];

export default function CartPage() {
  const { data: session } = useSession();
  const { items, getTotalPaisa, getSubtotalPaisa, couponCode, couponDiscountPaisa, clearCart, updateQuantity, removeItem } = useCartStore();
  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [placing, setPlacing] = useState(false);
  const [orderNum, setOrderNum] = useState("");

  const [addr, setAddr] = useState({
    name: (session?.user?.name ?? ""),
    phone: "",
    address: "",
    city: "",
    province: "Punjab",
  });
  const [payment, setPayment] = useState("cod");

  function setA(k: string, v: string) {
    setAddr((p) => ({ ...p, [k]: v }));
  }

  const subtotal = getSubtotalPaisa();
  const total = getTotalPaisa();

  async function placeOrder() {
    if (!addr.name || !addr.phone || !addr.address || !addr.city) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedVariants: i.selectedVariants,
          })),
          shippingAddress: addr,
          paymentMethod: payment,
          couponCode: couponCode || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrderNum(data.order.orderNumber);
        clearCart();
        setStep("success");
      }
    } finally {
      setPlacing(false);
    }
  }

  if (step === "success") {
    return (
      <div className="container-pad py-20 text-center max-w-md mx-auto">
        <div className="text-6xl mb-5">🎉</div>
        <h1 className="font-display font-bold text-2xl text-brand mb-2">Order Placed!</h1>
        <p className="text-muted mb-1">Your order <strong>{orderNum}</strong> has been confirmed.</p>
        <p className="text-muted text-sm mb-8">You&apos;ll receive a confirmation shortly. We&apos;ll deliver to your address soon!</p>
        <Link href="/products" className="btn-primary inline-flex">Continue Shopping →</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-pad py-20 text-center max-w-sm mx-auto">
        <div className="text-5xl mb-4">🛒</div>
        <h1 className="font-display font-bold text-xl text-brand mb-2">Your cart is empty</h1>
        <p className="text-muted text-sm mb-6">Add some products and come back here to checkout.</p>
        <Link href="/products" className="btn-primary inline-flex">Browse Products →</Link>
      </div>
    );
  }

  return (
    <div className="container-pad py-8">
      <h1 className="font-display font-bold text-2xl text-brand mb-6">
        {step === "cart" ? "Your Cart" : "Checkout"}
      </h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        {/* Left */}
        <div className="space-y-4">
          {step === "cart" ? (
            <>
              {items.map((item) => (
                <div key={`${item.productId}-${JSON.stringify(item.selectedVariants)}`}
                  className="card-sm flex gap-4">
                  <div className="relative w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-surface">
                    <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="80px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.slug}`} className="font-semibold text-sm hover:text-accent">
                      {item.name}
                    </Link>
                    {Object.keys(item.selectedVariants).length > 0 && (
                      <p className="text-xs text-muted mt-0.5">
                        {Object.entries(item.selectedVariants).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1 border border-border rounded-lg overflow-hidden">
                        <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.selectedVariants)}
                          className="w-7 h-7 flex items-center justify-center text-muted hover:bg-surface text-sm">−</button>
                        <span className="w-7 text-center text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.selectedVariants)}
                          className="w-7 h-7 flex items-center justify-center text-muted hover:bg-surface text-sm">+</button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-sm">{formatPrice(item.priceInPaisa * item.quantity)}</span>
                        <button onClick={() => removeItem(item.productId, item.selectedVariants)}
                          className="text-red-400 hover:text-red-500 text-xs">🗑️</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <Button onClick={() => setStep("checkout")} variant="primary" fullWidth size="lg" className="mt-4">
                Proceed to Checkout →
              </Button>
            </>
          ) : (
            <div className="card space-y-4">
              <h2 className="font-bold text-base text-brand">Delivery Details</h2>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Full Name *" value={addr.name} onChange={(e) => setA("name", e.target.value)} placeholder="Ahmed Khan" />
                <Input label="Phone *" value={addr.phone} onChange={(e) => setA("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
                <div className="col-span-2">
                  <Input label="Address *" value={addr.address} onChange={(e) => setA("address", e.target.value)} placeholder="House/Flat, Street, Area" />
                </div>
                <Input label="City *" value={addr.city} onChange={(e) => setA("city", e.target.value)} placeholder="Lahore" />
                <Select
                  label="Province"
                  value={addr.province}
                  onChange={(e) => setA("province", e.target.value)}
                  options={PROVINCES.map((p) => ({ value: p, label: p }))}
                />
              </div>

              <div>
                <p className="label mb-2">Payment Method</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "cod", label: "💵 Cash on Delivery" },
                    { value: "jazzcash", label: "📱 JazzCash" },
                    { value: "easypaisa", label: "📲 EasyPaisa" },
                    { value: "bank_transfer", label: "🏦 Bank Transfer" },
                  ].map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPayment(p.value)}
                      className={`px-4 py-3 rounded-xl border-2 text-sm font-semibold text-left transition-all ${
                        payment === p.value
                          ? "border-accent bg-accent/5 text-accent"
                          : "border-border text-text hover:border-accent/40"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                onClick={placeOrder}
                loading={placing}
                disabled={!addr.name || !addr.phone || !addr.address || !addr.city}
                variant="primary"
                fullWidth
                size="lg"
              >
                🔒 Place Order — {formatPrice(total)}
              </Button>
              <button onClick={() => setStep("cart")} className="w-full text-center text-sm text-muted hover:text-accent transition-colors">
                ← Back to Cart
              </button>
            </div>
          )}
        </div>

        {/* Order Summary */}
        <div className="card space-y-3 sticky top-24">
          <h2 className="font-bold text-base text-brand">Order Summary</h2>
          {items.map((item) => (
            <div key={item.productId} className="flex justify-between text-sm">
              <span className="text-muted truncate flex-1 mr-2">{item.name} × {item.quantity}</span>
              <span className="font-semibold shrink-0">{formatPrice(item.priceInPaisa * item.quantity)}</span>
            </div>
          ))}
          <div className="border-t border-border pt-3 space-y-1.5">
            <div className="flex justify-between text-sm text-muted">
              <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
            </div>
            {couponDiscountPaisa > 0 && (
              <div className="flex justify-between text-sm text-success font-semibold">
                <span>Discount ({couponCode})</span><span>− {formatPrice(couponDiscountPaisa)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-muted">
              <span>Delivery</span>
              <span className={subtotal >= 200000 ? "text-success font-semibold" : ""}>
                {subtotal >= 200000 ? "FREE 🎉" : "At checkout"}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base text-brand pt-1 border-t border-border">
              <span>Total</span><span>{formatPrice(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
