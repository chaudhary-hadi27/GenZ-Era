"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ProductCarousel } from "@/components/public/ProductCarousel";
import { LiveBuyerCounter } from "@/components/public/LiveBuyerCounter";
import { formatPrice } from "@/lib/utils";
import type { CartItem } from "@/store/cartStore";
import type { PricingProduct } from "@/lib/pricing";

interface CartItemsSectionProps {
  items: CartItem[];
  subtotal: number;
  total: number;
  freeShippingThresholdPaisa: number;
  deliveryFeePaisa?: number;
  recommendations: PricingProduct[];
  onUpdateQuantity: (
    productId: string,
    quantity: number,
    selectedVariants?: Record<string, string>
  ) => void;
  onRemoveItem: (productId: string, selectedVariants?: Record<string, string>) => void;
  onProceedToCheckout: () => void;
}

export function CartItemsSection({
  items,
  subtotal,
  total,
  freeShippingThresholdPaisa,
  deliveryFeePaisa = 0,
  recommendations,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartItemsSectionProps) {
  return (
    <div className="space-y-4">
      <div className="card p-0 overflow-hidden divide-y divide-border">
        {items.map((item) => (
          <div
            key={`${item.productId}-${JSON.stringify(item.selectedVariants)}`}
            className="flex flex-col sm:flex-row gap-3 sm:gap-6 p-3.5 sm:p-5 hover:bg-surface/50 transition-colors"
          >
            <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
              <div className="relative w-20 h-20 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-surface border border-border">
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 96px, 112px"
                />
              </div>

              <div className="flex flex-col justify-between py-1 h-full min-w-0 flex-1">
                <div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="font-bold text-base text-brand hover:text-accent transition-colors line-clamp-2 leading-snug"
                  >
                    {item.name}
                  </Link>
                  {Object.keys(item.selectedVariants).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {Object.entries(item.selectedVariants).map(([k, v]) => (
                        <span
                          key={k}
                          className="text-[10px] font-semibold text-muted bg-surface px-2 py-0.5 rounded-full border border-border"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-1.5">
                    <LiveBuyerCounter productId={item.productId} compact />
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
                <button
                  onClick={() =>
                    onUpdateQuantity(item.productId, item.quantity - 1, item.selectedVariants)
                  }
                  className="w-8 h-8 flex items-center justify-center text-muted hover:text-text hover:bg-surface rounded-lg transition-all"
                >
                  −
                </button>
                <span className="w-8 flex items-center justify-center text-sm font-bold select-none">
                  {item.quantity}
                </span>
                <button
                  onClick={() =>
                    onUpdateQuantity(item.productId, item.quantity + 1, item.selectedVariants)
                  }
                  className="w-8 h-8 flex items-center justify-center text-muted hover:text-text hover:bg-surface rounded-lg transition-all"
                >
                  +
                </button>
              </div>

              <button
                onClick={() => onRemoveItem(item.productId, item.selectedVariants)}
                className="text-xs font-semibold text-muted hover:text-red-500 transition-colors flex items-center gap-1 self-center sm:self-end"
              >
                <span>Remove</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {deliveryFeePaisa === 0 || freeShippingThresholdPaisa === 0 ? (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center justify-center gap-2">
          <span className="text-sm font-bold text-green-700">
            FREE Delivery Storewide — Zero shipping charges on your order today!
          </span>
        </div>
      ) : (
        subtotal < freeShippingThresholdPaisa ? (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-amber-900">
                  Add {formatPrice(freeShippingThresholdPaisa - subtotal)} more to unlock{" "}
                  <span className="text-amber-600">FREE Shipping</span> (Save {formatPrice(deliveryFeePaisa)})
                </span>
              </div>
            </div>
            <div className="w-full bg-surface rounded-full h-2.5 overflow-hidden border border-amber-200/50 relative shadow-inner">
              <div
                className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-700 ease-in-out"
                style={{ width: `${Math.min(100, (subtotal / freeShippingThresholdPaisa) * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center justify-center gap-2">
            <span className="text-sm font-bold text-green-700">
              You unlocked FREE delivery (Saved {formatPrice(deliveryFeePaisa)})!
            </span>
          </div>
        )
      )}

      <div className="lg:hidden mt-6">
        <Button
          onClick={onProceedToCheckout}
          variant="primary"
          fullWidth
          size="lg"
          className="h-14 font-extrabold text-base shadow-md shadow-brand/20"
        >
          Proceed to Checkout ({formatPrice(total)}) →
        </Button>
      </div>

      {recommendations.length > 0 && (
        <div className="mt-12">
          <ProductCarousel products={recommendations} title="🔥 Frequently Bought Together" />
        </div>
      )}
    </div>
  );
}
