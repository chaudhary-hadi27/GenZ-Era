"use client";

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { CartTrustBoxes } from "@/components/public/CartTrustBoxes";
import { formatPrice } from "@/lib/utils";
import type { CartItem } from "@/store/cartStore";

interface CartOrderSummaryProps {
  items: CartItem[];
  step: "cart" | "checkout";
  subtotal: number;
  shippingFeePaisa: number;
  total: number;
  freeShippingThresholdPaisa: number;
  couponCode: string | null;
  couponInput: string;
  onCouponInputChange: (val: string) => void;
  applyingCoupon: boolean;
  couponMsg: { text: string; isError: boolean };
  couponDiscountPaisa: number;
  onApplyCoupon: (e: React.FormEvent) => void;
  onRemoveCoupon: () => void;
  userCoins: number;
  useCoins: boolean;
  onToggleCoins: () => void;
  coinDiscountVal: number;
  onProceedToCheckout: () => void;
}

export function CartOrderSummary({
  items,
  step,
  subtotal,
  shippingFeePaisa,
  total,
  freeShippingThresholdPaisa,
  couponCode,
  couponInput,
  onCouponInputChange,
  applyingCoupon,
  couponMsg,
  couponDiscountPaisa,
  onApplyCoupon,
  onRemoveCoupon,
  userCoins,
  useCoins,
  onToggleCoins,
  coinDiscountVal,
  onProceedToCheckout,
}: CartOrderSummaryProps) {
  return (
    <div className="w-full lg:flex-1 lg:max-w-[380px]">
      <div className="card space-y-5 sticky top-24 z-10 border-2 border-border/60 shadow-xl shadow-brand/5">
        <h2 className="font-bold text-xl text-brand pb-3 border-b border-border">Order Summary</h2>

        <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-3 text-sm group">
              <div className="relative w-12 h-12 rounded-lg bg-surface border border-border shrink-0 overflow-hidden">
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
                <div className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-brand text-white text-[10px] font-bold rounded-full flex items-center justify-center p-0.5 z-10">
                  {item.quantity}
                </div>
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <span className="text-text font-semibold truncate group-hover:text-accent transition-colors block">
                  {item.name}
                </span>
                <span className="font-bold text-brand mt-0.5">
                  {formatPrice(item.priceInPaisa * item.quantity)}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-4">
          <form onSubmit={onApplyCoupon} className="mb-4">
            <label className="text-xs font-bold text-brand mb-1.5 block">Have a coupon code?</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
                placeholder="ENTER CODE"
                className="input font-mono flex-1 uppercase h-10 text-sm"
                disabled={applyingCoupon}
              />
              {couponCode ? (
                <div className="flex gap-2 w-full">
                  <Button
                    type="button"
                    onClick={onRemoveCoupon}
                    variant="ghost"
                    className="h-10 px-3 text-red-500 hover:bg-red-50 hover:border-red-200"
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <Button
                  type="submit"
                  loading={applyingCoupon}
                  variant="secondary"
                  className="h-10 px-4 whitespace-nowrap text-sm"
                >
                  Apply
                </Button>
              )}
            </div>
            {couponMsg.text && (
              <p
                className={`text-xs mt-2 font-semibold ${
                  couponMsg.isError ? "text-red-500" : "text-green-600"
                }`}
              >
                {couponMsg.text}
              </p>
            )}
          </form>

          {userCoins > 0 && (
            <div className="pt-2 border-t border-border mt-4">
              <div className="flex items-center justify-between bg-amber-50 border border-amber-100 p-2.5 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🪙</span>
                  <div>
                    <div className="text-xs font-bold text-amber-900">Use {userCoins} Coins</div>
                    <div className="text-[10px] text-amber-700 font-medium">
                      Worth {formatPrice(userCoins * 100)} discount
                    </div>
                  </div>
                </div>
                <button
                  onClick={onToggleCoins}
                  className={`w-10 h-5 rounded-full relative transition-colors ${
                    useCoins ? "bg-amber-500" : "bg-amber-200"
                  }`}
                >
                  <div
                    className={`absolute top-0.5 w-4 h-4 bg-surface rounded-full transition-all ${
                      useCoins ? "left-5.5" : "left-0.5"
                    }`}
                  />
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
            <span
              className={
                shippingFeePaisa === 0
                  ? "text-green-600 font-bold"
                  : "font-semibold text-text"
              }
            >
              {shippingFeePaisa === 0 ? "FREE" : formatPrice(shippingFeePaisa)}
            </span>
          </div>

          <div className="flex justify-between items-end pt-3 mt-1 border-t border-border">
            <div className="flex flex-col">
              <span className="font-bold text-lg text-brand">Total</span>
              <span className="text-[10px] text-muted">Including taxes</span>
            </div>
            <span className="font-display font-black text-2xl text-accent">
              {formatPrice(total)}
            </span>
          </div>
        </div>

        <CartTrustBoxes productIds={items.map((i) => i.productId)} />

        {step === "cart" && (
          <div className="hidden lg:block pt-2">
            <Button
              onClick={onProceedToCheckout}
              variant="primary"
              fullWidth
              size="lg"
              className="h-14 font-extrabold text-base shadow-md shadow-brand/20"
            >
              Proceed to Checkout →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
