"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/cartStore";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { formatPrice } from "@/lib/utils";
import { ProductCarousel } from "@/components/public/ProductCarousel";
import { LiveBuyerCounter } from "@/components/public/LiveBuyerCounter";
import { CartTrustBoxes } from "@/components/public/CartTrustBoxes";

const PROVINCES = [
  "Punjab", "Sindh", "KPK", "Balochistan",
  "Islamabad (ICT)", "AJK", "Gilgit-Baltistan",
];

export default function CartPage() {
  const { data: session } = useSession();
  const { items, getTotalPaisa, getSubtotalPaisa, couponCode, couponDiscountPaisa, setCoupon, clearCart, updateQuantity, removeItem, removeCoupon } = useCartStore();
  
  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [placing, setPlacing] = useState(false);
  const [orderNum, setOrderNum] = useState("");
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  
  // Receipt State
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  
  // Coupon state
  const [couponInput, setCouponInput] = useState(couponCode || "");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponMsg, setCouponMsg] = useState({ text: "", isError: false });

  useEffect(() => {
    fetch("/api/products?limit=8&sortBy=sales")
      .then(res => res.json())
      .then(data => setRecommendations(data.products || []))
      .catch(() => {});
      
    fetch("/api/settings/public")
      .then(res => res.json())
      .then(data => setSettings(data.settings))
      .catch(() => {});
  }, []);

  // Validate cart items — remove products that no longer exist
  useEffect(() => {
    if (items.length === 0) return;
    const productIds = [...new Set(items.map((i) => i.productId))];
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productIds }),
    })
      .then((res) => res.json())
      .then((data) => {
        const validIds = new Set(data.validIds || []);
        items.forEach((item) => {
          if (!validIds.has(item.productId)) {
            removeItem(item.productId, item.selectedVariants);
            console.log(`Removed deleted product from cart: ${item.name}`);
          }
        });
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [addr, setAddr] = useState({
    name: (session?.user?.name ?? ""),
    phone: "",
    address: "",
    city: "",
    province: "Punjab",
  });
  const [payment, setPayment] = useState("cod");
  const [useCoins, setUseCoins] = useState(false);

  function setA(k: string, v: string) {
    setAddr((p) => ({ ...p, [k]: v }));
  }

  const subtotal = getSubtotalPaisa();
  
  // @ts-expect-error
  const userCoins = (session?.user?.coins as number) ?? 0;
  const coinDiscountVal = useCoins ? Math.min(userCoins * 100, subtotal - couponDiscountPaisa) : 0;
  const total = subtotal - couponDiscountPaisa - coinDiscountVal;

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput) {
      handleRemoveCoupon();
      return;
    }
    
    setApplyingCoupon(true);
    setCouponMsg({ text: "", isError: false });
    
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, orderTotalRs: subtotal / 100 }),
      });
      const data = await res.json();
      
      if (!res.ok || !data.valid) {
        setCouponMsg({ text: data.error || "Invalid coupon", isError: true });
        removeCoupon();
        return;
      }
      
      setCoupon(data.code, data.discountRs * 100);
      setCouponMsg({ text: data.message || "Coupon applied successfully!", isError: false });
    } catch {
      setCouponMsg({ text: "Failed to validate coupon", isError: true });
    } finally {
      setApplyingCoupon(false);
    }
  }
  
  function handleRemoveCoupon() {
    removeCoupon();
    setCouponInput("");
    setCouponMsg({ text: "", isError: false });
  }

  // Recalculate coupon validity if cart contents change
  useEffect(() => {
    if (couponCode && subtotal > 0) {
      if (couponDiscountPaisa >= subtotal) {
        handleRemoveCoupon(); // discount can't exceed subtotal
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  async function placeOrder() {
    if (!addr.name || !addr.phone || !addr.address || !addr.city || (payment !== "cod" && !receiptFile)) return;
    setPlacing(true);
    try {
      let receiptData = null;
      if (['jazzcash', 'easypaisa', 'bank_transfer'].includes(payment) && receiptFile) {
        const fd = new FormData();
        fd.append("file", receiptFile);
        fd.append("type", "receipt");
        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (uploadRes.ok) {
          receiptData = await uploadRes.json();
        }
      }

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
          paymentReceiptUrl: receiptData?.url || undefined,
          paymentReceiptPublicId: receiptData?.publicId || undefined,
          couponCode: couponCode || undefined,
          useCoins: useCoins,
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
      <div className="container-pad py-20 text-center max-w-lg mx-auto">
        <div className="text-7xl mb-6 animate-bounce">🎉</div>
        <h1 className="font-display font-bold text-3xl text-brand mb-3">Order Confirmed!</h1>
        <p className="text-muted text-lg mb-2">Thank you for shopping with us.</p>
        <p className="font-bold text-text bg-surface inline-block px-4 py-2 rounded-xl border border-border mb-8">
          Order # {orderNum}
        </p>
        
        {recommendations.length > 0 && (
          <div className="text-left mb-8 pt-8 border-t border-border mt-8">
            <ProductCarousel products={recommendations} title="You Might Also Like" />
          </div>
        )}

        <Link href="/products" className="btn-primary inline-flex mt-8 text-lg px-8 py-3">Continue Shopping →</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-pad py-24 text-center max-w-md mx-auto min-h-[60vh] flex flex-col items-center justify-center">
        <div className="text-6xl mb-6 opacity-80">🛍️</div>
        <h1 className="font-display font-bold text-2xl text-brand mb-3">Your cart is empty</h1>
        <p className="text-muted text-sm mb-8 leading-relaxed max-w-[250px] mx-auto">Looks like you haven&apos;t added anything to your cart yet. Let&apos;s change that!</p>
        <Link href="/products" className="btn-primary inline-flex text-base px-8 py-3">Explore Products →</Link>
      </div>
    );
  }

  const FREE_SHIPPING_THRESHOLD = 200000; // Rs. 2000

  return (
    <div className="container-pad py-8 pb-32">
      <div className="flex items-center gap-3 mb-8">
        <Link href={step === "checkout" ? "#" : "/products"} onClick={(e) => {
          if (step === "checkout") {
            e.preventDefault();
            setStep("cart");
          }
        }} className="text-muted hover:text-text text-sm font-semibold transition-colors">
          ← {step === "checkout" ? "Back to Cart" : "Continue Shopping"}
        </Link>
      </div>

      <h1 className="font-display font-bold text-3xl text-brand mb-6 sm:mb-8">
        {step === "cart" ? "Your Cart" : "Checkout"}
      </h1>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Side */}
        <div className="w-full lg:flex-[2]">
          {step === "cart" ? (
            <div className="space-y-4">
              {/* Items List */}
              <div className="card p-0 overflow-hidden divide-y divide-border">
                {items.map((item) => (
                  <div key={`${item.productId}-${JSON.stringify(item.selectedVariants)}`}
                    className="flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 sm:p-5 hover:bg-surface/50 transition-colors">
                    
                    <div className="flex items-start gap-4 flex-1">
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-surface border border-border">
                        <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="(max-width: 640px) 96px, 112px" />
                      </div>
                      
                      <div className="flex flex-col justify-between py-1 h-full min-w-0 flex-1">
                        <div>
                          <Link href={`/products/${item.slug}`} className="font-bold text-base text-brand hover:text-accent transition-colors line-clamp-2 leading-snug">
                            {item.name}
                          </Link>
                          {Object.keys(item.selectedVariants).length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {Object.entries(item.selectedVariants).map(([k, v]) => (
                                <span key={k} className="text-[10px] font-semibold text-muted bg-surface px-2 py-0.5 rounded-full border border-border">
                                  {v}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="mt-1.5">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-700 border border-orange-200">
                              🔥 Selling Fast
                            </span>
                          </div>
                        </div>
                        <div className="font-display font-bold text-brand mt-2 sm:hidden">
                          {formatPrice(item.priceInPaisa)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:flex-col sm:justify-start sm:items-end gap-3 sm:gap-4 sm:w-32 shrink-0 border-t border-border sm:border-0 pt-4 sm:pt-0 mt-2 sm:mt-0">
                      <div className="font-display font-bold text-lg text-brand hidden sm:block">
                        {formatPrice(item.priceInPaisa * item.quantity)}
                      </div>
                      
                      <div className="flex items-center gap-1 border border-border rounded-xl p-1 bg-surface shrink-0 h-10">
                        <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.selectedVariants)}
                          className="w-8 h-8 flex items-center justify-center text-muted hover:text-text hover:bg-surface rounded-lg transition-all">−</button>
                        <span className="w-8 flex items-center justify-center text-sm font-bold select-none">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.selectedVariants)}
                          className="w-8 h-8 flex items-center justify-center text-muted hover:text-text hover:bg-surface rounded-lg transition-all">+</button>
                      </div>

                      <button onClick={() => removeItem(item.productId, item.selectedVariants)}
                        className="text-xs font-semibold text-muted hover:text-red-500 transition-colors flex items-center gap-1 self-center sm:self-end">
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Free Shipping Progress Bar */}
              {subtotal < FREE_SHIPPING_THRESHOLD ? (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🚚</span>
                      <span className="text-sm font-bold text-amber-900">Add {formatPrice(FREE_SHIPPING_THRESHOLD - subtotal)} more for <span className="text-amber-600">FREE Shipping</span></span>
                    </div>
                  </div>
                  <div className="w-full bg-surface rounded-full h-2.5 overflow-hidden border border-amber-200/50 relative shadow-inner">
                    <div 
                      className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-700 ease-in-out"
                      style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center justify-center gap-2">
                  <span className="text-xl">🎉</span>
                  <span className="text-sm font-bold text-green-700">You unlocked FREE delivery!</span>
                </div>
              )}

              {/* Mobile Proceed Button (hidden on desktop) */}
              <div className="lg:hidden mt-6">
                <Button onClick={() => setStep("checkout")} variant="primary" fullWidth size="lg" className="h-14 font-extrabold text-base shadow-md shadow-brand/20">
                  Proceed to Checkout ({formatPrice(total)}) →
                </Button>
              </div>

              {/* Related products carousel in cart */}
              {recommendations.length > 0 && (
                <div className="mt-12">
                  <ProductCarousel products={recommendations} title="🔥 Frequently Bought Together" />
                </div>
              )}
            </div>
          ) : (
            <div className="card space-y-6">
              <h2 className="font-bold text-xl text-brand pb-2 border-b border-border">Delivery Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
                <Input label="Full Name *" value={addr.name} onChange={(e) => setA("name", e.target.value)} placeholder="Ahmed Khan" />
                <Input label="Phone Number *" value={addr.phone} onChange={(e) => setA("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
                <div className="sm:col-span-2">
                  <Input label="Street Address *" value={addr.address} onChange={(e) => setA("address", e.target.value)} placeholder="House/Flat, Street, Area" />
                </div>
                <Input label="City *" value={addr.city} onChange={(e) => setA("city", e.target.value)} placeholder="Lahore" />
                <Select
                  label="Province *"
                  value={addr.province}
                  onChange={(e) => setA("province", e.target.value)}
                  options={PROVINCES.map((p) => ({ value: p, label: p }))}
                />
              </div>

              <div className="pt-2">
                <p className="font-bold text-base text-brand mb-3">Payment Method</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { value: "cod", label: "Cash on Delivery", icon: "💵", desc: "Pay when you receive" },
                    { value: "jazzcash", label: "JazzCash", icon: "📱", desc: "Instant transfer" },
                    { value: "easypaisa", label: "EasyPaisa", icon: "📲", desc: "Secure digital payment" },
                    { value: "bank_transfer", label: "Bank Transfer", icon: "🏦", desc: "Direct to bank" },
                  ].map((p) => (
                    <button
                      key={p.value}
                      onClick={() => {
                        setPayment(p.value);
                        setReceiptFile(null);
                        setReceiptPreview(null);
                      }}
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        payment === p.value
                          ? "border-accent bg-accent/5 ring-4 ring-accent/10"
                          : "border-border bg-surface hover:border-accent/40"
                      }`}
                    >
                      <span className="text-2xl mt-0.5">{p.icon}</span>
                      <div>
                        <div className={`font-bold text-sm ${payment === p.value ? "text-accent" : "text-text"}`}>{p.label}</div>
                        <div className="text-xs text-muted mt-0.5">{p.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {['jazzcash', 'easypaisa', 'bank_transfer'].includes(payment) && settings?.paymentCredentials && (
                  <div className="mt-6 p-5 border border-border rounded-xl bg-surface/50">
                    <h3 className="font-bold text-brand mb-2">Upload Payment Receipt</h3>
                    <p className="text-xs text-muted mb-4">Please transfer the total amount to the account below and upload a screenshot of the successful transaction.</p>
                    
                    {settings.paymentCredentials.filter((c: any) => {
                      const plat = c.platform?.toLowerCase() || "";
                      if (payment === "jazzcash") return plat.includes("jazz");
                      if (payment === "easypaisa") return plat.includes("easy");
                      // For bank transfer, show anything that is not purely Jazzcash or Easypaisa
                      if (payment === "bank_transfer") return !plat.includes("jazz") && !plat.includes("easy");
                      return false;
                    }).map((cred: any, idx: number) => (
                      <div key={idx} className="bg-white p-3 rounded-lg border border-border mb-4">
                        <div className="text-[10px] font-bold text-muted uppercase tracking-wider mb-1">{cred.platform}</div>
                        <div className="font-black text-lg text-brand">{cred.accountNumber}</div>
                        <div className="text-sm font-semibold text-text">{cred.accountName}</div>
                      </div>
                    ))}

                    <div className="relative aspect-[2/1] rounded-xl border-2 border-dashed border-border/50 hover:border-accent/50 group flex flex-col items-center justify-center overflow-hidden bg-white cursor-pointer transition-colors">
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setReceiptFile(f);
                            setReceiptPreview(URL.createObjectURL(f));
                          }
                        }}
                      />
                      {receiptPreview ? (
                        <div className="absolute inset-0 z-0">
                          <img src={receiptPreview} alt="Receipt Preview" className="w-full h-full object-contain" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-white text-xs font-bold bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">Change Image</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center p-4">
                          <span className="text-3xl mb-2 block opacity-50">🧾</span>
                          <span className="text-sm font-bold text-brand block">Click to upload screenshot</span>
                          <span className="text-[10px] text-muted block mt-1">PNG, JPG up to 5MB</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-border">
                {payment !== "cod" && !receiptFile && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold p-4 rounded-xl mb-4 flex items-center gap-2">
                    <span>⚠️</span>
                    <span>Please upload your payment receipt to complete your order.</span>
                  </div>
                )}
                <Button
                  onClick={placeOrder}
                  loading={placing}
                  disabled={!addr.name || !addr.phone || !addr.address || !addr.city || (payment !== "cod" && !receiptFile)}
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="h-14 font-extrabold text-base shadow-lg shadow-brand/20"
                >
                  🔒 Place Order • {formatPrice(total)}
                </Button>

                {/* Trust Signals */}
                <div className="flex items-center justify-center gap-4 py-3 mt-4 border border-border bg-surface/50 rounded-xl">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted font-bold">
                    <span className="text-base">🔒</span> Secure Payment
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted font-bold border-l border-border pl-4">
                    <span className="text-base">🛡️</span> Satisfaction Guarantee
                  </div>
                </div>
                <p className="text-center text-xs text-muted mt-4">
                  By placing your order, you agree to our Terms of Service and Privacy Policy.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Side — Order Summary Sidebar */}
        <div className="w-full lg:flex-1 lg:max-w-[380px]">
          <div className="card space-y-5 sticky top-24 z-10 border-2 border-border/60 shadow-xl shadow-brand/5">
            <h2 className="font-bold text-xl text-brand pb-3 border-b border-border">Order Summary</h2>
            
            {/* Items concise list */}
            <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3 text-sm group">
                  <div className="relative w-12 h-12 rounded-lg bg-surface border border-border shrink-0 overflow-hidden">
                    <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="48px" />
                    <div className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-brand text-white text-[10px] font-bold rounded-full flex items-center justify-center p-0.5 z-10">
                      {item.quantity}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <span className="text-text font-semibold truncate group-hover:text-accent transition-colors block">{item.name}</span>
                    <span className="font-bold text-brand mt-0.5">{formatPrice(item.priceInPaisa * item.quantity)}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="border-t border-border pt-4">
              {/* Coupon Form */}
              <form onSubmit={handleApplyCoupon} className="mb-4">
                <label className="text-xs font-bold text-brand mb-1.5 block">Have a coupon code?</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE"
                    className="input font-mono flex-1 uppercase h-10 text-sm"
                    disabled={applyingCoupon}
                  />
                  {couponCode ? (
                    <div className="flex gap-2 w-full">
                      <Button type="button" onClick={handleRemoveCoupon} variant="ghost" className="h-10 px-3 text-red-500 hover:bg-red-50 hover:border-red-200">
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <Button type="submit" loading={applyingCoupon} variant="secondary" className="h-10 px-4 whitespace-nowrap text-sm">
                      Apply
                    </Button>
                  )}
                </div>
                {couponMsg.text && (
                  <p className={`text-xs mt-2 font-semibold ${couponMsg.isError ? "text-red-500" : "text-green-600"}`}>
                    {couponMsg.text}
                  </p>
                )}
              </form>

              {/* Coins Toggle */}
              {userCoins > 0 && (
                <div className="pt-2 border-t border-border mt-4">
                  <div className="flex items-center justify-between bg-amber-50 border border-amber-100 p-2.5 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🪙</span>
                      <div>
                        <div className="text-xs font-bold text-amber-900">Use {userCoins} Coins</div>
                        <div className="text-[10px] text-amber-700 font-medium">Worth {formatPrice(userCoins * 100)} discount</div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setUseCoins(!useCoins)}
                      className={`w-10 h-5 rounded-full relative transition-colors ${useCoins ? "bg-amber-500" : "bg-amber-200"}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-surface rounded-full transition-all ${useCoins ? "left-5.5" : "left-0.5"}`} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-border pt-4 space-y-2.5">
              <div className="flex justify-between text-sm text-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-text">{formatPrice(subtotal)}</span>
              </div>
              
              {couponDiscountPaisa > 0 && (
                <div className="flex justify-between text-sm text-green-600 font-semibold bg-green-50 p-2 rounded-lg border border-green-100 -mx-2">
                  <span>Coupon Discount</span>
                  <span>− {formatPrice(couponDiscountPaisa)}</span>
                </div>
              )}

              {coinDiscountVal > 0 && (
                <div className="flex justify-between text-sm text-amber-600 font-semibold bg-amber-50 p-2 rounded-lg border border-amber-100 -mx-2">
                  <span>Coin Reward Used</span>
                  <span>− {formatPrice(coinDiscountVal)}</span>
                </div>
              )}

              {(couponDiscountPaisa > 0 || coinDiscountVal > 0) && (
                <div className="flex justify-between text-sm text-green-700 font-bold bg-green-100 p-2 rounded-lg border border-green-200 -mx-2 mt-1 shadow-sm">
                  <span>Total Savings</span>
                  <span>{formatPrice(couponDiscountPaisa + coinDiscountVal)}</span>
                </div>
              )}
              
              <div className="flex justify-between text-sm text-muted">
                <span>Delivery</span>
                <span className={subtotal >= FREE_SHIPPING_THRESHOLD ? "text-green-600 font-bold" : "font-semibold text-text"}>
                  {subtotal >= FREE_SHIPPING_THRESHOLD ? "FREE" : "Calculated next"}
                </span>
              </div>
              
              <div className="flex justify-between items-end pt-3 mt-1 border-t border-border">
                <div className="flex flex-col">
                  <span className="font-bold text-lg text-brand">Total</span>
                  <span className="text-[10px] text-muted">Including taxes</span>
                </div>
                <span className="font-display font-black text-2xl text-accent">{formatPrice(total)}</span>
              </div>
            </div>

            <CartTrustBoxes productIds={items.map((i) => i.productId)} />

            {step === "cart" && (
              <div className="hidden lg:block pt-2">
                <Button onClick={() => setStep("checkout")} variant="primary" fullWidth size="lg" className="h-14 font-extrabold text-base shadow-md shadow-brand/20">
                  Proceed to Checkout →
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
