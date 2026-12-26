"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/cartStore";
import { ProductCarousel } from "@/components/public/ProductCarousel";
import { LiveBuyerCounter } from "@/components/public/LiveBuyerCounter";
import { CartItemsSection } from "@/components/public/cart/CartItemsSection";
import {
  CartCheckoutSection,
  type PaymentCredential,
  type ShippingAddress,
} from "@/components/public/cart/CartCheckoutSection";
import { CartOrderSummary } from "@/components/public/cart/CartOrderSummary";
import { uploadFile } from "@/lib/upload-client";
import type { PricingProduct } from "@/lib/pricing";

interface PublicSettings {
  paymentCredentials?: PaymentCredential[];
  freeShippingThreshold?: number;
  deliveryFee?: number;
}

export default function CartPage() {
  const { data: session } = useSession();
  const {
    items,
    getSubtotalPaisa,
    couponCode,
    couponDiscountPaisa,
    setCoupon,
    clearCart,
    updateQuantity,
    removeItem,
    removeCoupon,
  } = useCartStore();

  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [placing, setPlacing] = useState(false);
  const [orderNum, setOrderNum] = useState("");
  const [recommendations, setRecommendations] = useState<PricingProduct[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState(couponCode || "");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponMsg, setCouponMsg] = useState({ text: "", isError: false });

  useEffect(() => {
    fetch("/api/products?limit=8&sortBy=sales")
      .then((res) => res.json())
      .then((data: { products?: PricingProduct[] }) => setRecommendations(data.products || []))
      .catch(() => {});

    fetch("/api/settings/public")
      .then((res) => res.json())
      .then((data: { settings?: PublicSettings }) => setSettings(data.settings ?? null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    const productIds = [...new Set(items.map((i) => i.productId))];
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productIds }),
    })
      .then((res) => res.json())
      .then((data: { validIds?: string[] }) => {
        const validIds = new Set(data.validIds || []);
        items.forEach((item) => {
          if (!validIds.has(item.productId)) {
            removeItem(item.productId, item.selectedVariants);
          }
        });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [addr, setAddr] = useState<ShippingAddress>({
    name: session?.user?.name ?? "",
    phone: "",
    address: "",
    city: "",
    province: "Punjab",
  });
  const [payment, setPayment] = useState("cod");
  const [useCoins, setUseCoins] = useState(false);

  function setAddrField(k: keyof ShippingAddress, v: string) {
    setAddr((prev) => ({ ...prev, [k]: v }));
  }

  const subtotal = getSubtotalPaisa();
  const freeShippingThresholdPaisa =
    typeof settings?.freeShippingThreshold === "number"
      ? settings.freeShippingThreshold * 100
      : 200000;
  const deliveryFeePaisa =
    typeof settings?.deliveryFee === "number" ? settings.deliveryFee * 100 : 0;
  const isPro = Boolean(session?.user?.isPro);
  const qualifiesFreeShipping =
    isPro ||
    (freeShippingThresholdPaisa > 0 && subtotal >= freeShippingThresholdPaisa);
  const shippingFeePaisa = qualifiesFreeShipping ? 0 : deliveryFeePaisa;
  const userCoins = session?.user?.coins ?? 0;
  const coinDiscountVal = useCoins ? Math.min(userCoins * 100, subtotal - couponDiscountPaisa) : 0;
  const total = Math.max(0, subtotal + shippingFeePaisa - couponDiscountPaisa - coinDiscountVal);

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

  useEffect(() => {
    if (couponCode && subtotal > 0 && couponDiscountPaisa >= subtotal) {
      handleRemoveCoupon();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  async function placeOrder() {
    if (!addr.name || !addr.phone || !addr.address || !addr.city || (payment !== "cod" && !receiptFile)) {
      return;
    }
    setPlacing(true);
    try {
      let receiptData: { url: string; publicId: string } | null = null;
      if (["jazzcash", "easypaisa", "bank_transfer"].includes(payment) && receiptFile) {
        try {
          receiptData = await uploadFile(receiptFile, "receipt");
        } catch {
          return;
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
          useCoins,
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

        <Link href="/products" className="btn-primary inline-flex mt-8 text-lg px-8 py-3">
          Continue Shopping →
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-pad py-24 text-center max-w-md mx-auto min-h-[60vh] flex flex-col items-center justify-center">
        <div className="text-6xl mb-6 opacity-80">🛍️</div>
        <h1 className="font-display font-bold text-2xl text-brand mb-3">Your cart is empty</h1>
        <p className="text-muted text-sm mb-8 leading-relaxed max-w-[250px] mx-auto">
          Looks like you haven&apos;t added anything to your cart yet. Let&apos;s change that!
        </p>
        <Link href="/products" className="btn-primary inline-flex text-base px-8 py-3">
          Explore Products →
        </Link>
      </div>
    );
  }

  return (
    <div className="container-pad py-8 pb-32">
      <div className="flex items-center gap-3 mb-8">
        <Link
          href={step === "checkout" ? "#" : "/products"}
          onClick={(e) => {
            if (step === "checkout") {
              e.preventDefault();
              setStep("cart");
            }
          }}
          className="text-muted hover:text-text text-sm font-semibold transition-colors"
        >
          ← {step === "checkout" ? "Back to Cart" : "Continue Shopping"}
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
        <h1 className="font-display font-bold text-3xl text-brand">
          {step === "cart" ? "Your Cart" : "Checkout"}
        </h1>
        {step === "cart" && items.length > 0 && (
          <LiveBuyerCounter productIds={items.map((i) => i.productId)} />
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:flex-[2]">
          {step === "cart" ? (
            <CartItemsSection
              items={items}
              subtotal={subtotal}
              total={total}
              freeShippingThresholdPaisa={freeShippingThresholdPaisa}
              deliveryFeePaisa={deliveryFeePaisa}
              recommendations={recommendations}
              onUpdateQuantity={updateQuantity}
              onRemoveItem={removeItem}
              onProceedToCheckout={() => setStep("checkout")}
            />
          ) : (
            <CartCheckoutSection
              addr={addr}
              onAddrChange={setAddrField}
              payment={payment}
              onPaymentChange={(p) => {
                setPayment(p);
                setReceiptFile(null);
                setReceiptPreview(null);
              }}
              paymentCredentials={settings?.paymentCredentials}
              receiptFile={receiptFile}
              receiptPreview={receiptPreview}
              onReceiptSelect={(f) => {
                setReceiptFile(f);
                setReceiptPreview(URL.createObjectURL(f));
              }}
              total={total}
              placing={placing}
              onPlaceOrder={placeOrder}
            />
          )}
        </div>

        <CartOrderSummary
          items={items}
          step={step}
          subtotal={subtotal}
          shippingFeePaisa={shippingFeePaisa}
          total={total}
          freeShippingThresholdPaisa={freeShippingThresholdPaisa}
          couponCode={couponCode}
          couponInput={couponInput}
          onCouponInputChange={setCouponInput}
          applyingCoupon={applyingCoupon}
          couponMsg={couponMsg}
          couponDiscountPaisa={couponDiscountPaisa}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          userCoins={userCoins}
          useCoins={useCoins}
          onToggleCoins={() => setUseCoins(!useCoins)}
          coinDiscountVal={coinDiscountVal}
          onProceedToCheckout={() => setStep("checkout")}
        />
      </div>
    </div>
  );
}
