"use client";

import { useMemo, useState } from "react";
import { Check, Layers, Truck } from "lucide-react";
import { formatPrice, getCoverImage } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import { ProductImages, type ProductImageItem } from "./ProductImages";
import { VariantSelector, type VariantGroup } from "./VariantSelector";
import { AddToCartButton } from "./AddToCartButton";
import { WishlistButton } from "./WishlistButton";

interface ProductPurchaseSectionProps {
  product: {
    id: string;
    name: string;
    slug: string;
    basePriceInPaisa: number;
    comparePriceInPaisa: number | null;
    stock: number;
    lowStockThreshold: number;
    trackStock: boolean;
    totalSales: number;
    averageRating: number;
    reviewCount: number;
  };
  images: ProductImageItem[];
  variants: VariantGroup[];
  savingsPct: number;
  freeShippingThresholdRs: number;
  deliveryFeeRs?: number;
  hasFreeShippingDeal?: boolean;
  headerMeta?: React.ReactNode;
  afterActions?: React.ReactNode;
}

export function ProductPurchaseSection({
  product,
  images,
  variants,
  savingsPct,
  freeShippingThresholdRs,
  deliveryFeeRs = 0,
  hasFreeShippingDeal = false,
  headerMeta,
  afterActions,
}: ProductPurchaseSectionProps) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUIStore((s) => s.openCart);

  // Initialize default selection to first in-stock option per group
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const group of variants) {
      const firstValid =
        group.options.find((o) => !product.trackStock || o.stock > 0) ??
        group.options[0];
      if (firstValid) init[group.type] = firstValid.label;
    }
    return init;
  });

  const [multiColorMode, setMultiColorMode] = useState(false);
  const [multiColorQty, setMultiColorQty] = useState<Record<string, number>>({});
  const [quantity, setQuantity] = useState(1);

  const colorGroup = variants.find((v) =>
    ["color", "colour"].includes(v.type.toLowerCase())
  );
  const selectedColor = colorGroup ? selectedVariants[colorGroup.type] : undefined;

  // Compute total variant price modifier
  const variantModifierPaisa = useMemo(() => {
    let mod = 0;
    for (const group of variants) {
      const label = selectedVariants[group.type];
      if (!label) continue;
      const opt = group.options.find((o) => o.label === label);
      if (opt) mod += Number(opt.priceModifier ?? 0);
    }
    return mod;
  }, [variants, selectedVariants]);

  const effectivePrice = Math.max(0, product.basePriceInPaisa + variantModifierPaisa);
  const comparePrice = product.comparePriceInPaisa;
  const savings =
    comparePrice && comparePrice > effectivePrice ? comparePrice - effectivePrice : 0;

  const isOutOfStock = product.trackStock && product.stock <= 0;
  const isLowStock =
    product.trackStock &&
    product.stock > 0 &&
    product.stock <= product.lowStockThreshold;

  // Pick image matching selected color (or cover)
  const activeImageUrl = useMemo(() => {
    if (selectedColor) {
      const match = images.find((img) => {
        const cols = [
          ...(Array.isArray(img.colors) ? img.colors : []),
          ...(img.color ? [img.color] : []),
        ];
        return cols.some((c) => c.toLowerCase() === selectedColor.toLowerCase());
      });
      if (match) return match.url;
    }
    return getCoverImage(images);
  }, [images, selectedColor]);

  function handleSelectColorFromImage(color: string) {
    if (!colorGroup) return;
    const match = colorGroup.options.find(
      (o) => o.label.toLowerCase() === color.toLowerCase()
    );
    if (match) {
      setSelectedVariants((prev) => ({ ...prev, [colorGroup.type]: match.label }));
    }
  }

  function handleAddMultiColors() {
    if (!colorGroup) return;
    const entries = Object.entries(multiColorQty).filter(([, qty]) => qty > 0);
    if (entries.length === 0) return;

    for (const [colorLabel, qty] of entries) {
      const opt = colorGroup.options.find((o) => o.label === colorLabel);
      if (!opt) continue;
      // Combine with any other non-color variant selected (e.g. Size)
      let otherMod = 0;
      const comboVariants: Record<string, string> = { ...selectedVariants, [colorGroup.type]: colorLabel };
      for (const g of variants) {
        if (g.type === colorGroup.type) continue;
        const chosen = comboVariants[g.type];
        const found = g.options.find((o) => o.label === chosen);
        if (found) otherMod += Number(found.priceModifier ?? 0);
      }
      const itemPrice = Math.max(0, product.basePriceInPaisa + Number(opt.priceModifier ?? 0) + otherMod);
      const matchImg = images.find((img) => {
        const cols = [
          ...(Array.isArray(img.colors) ? img.colors : []),
          ...(img.color ? [img.color] : []),
        ];
        return cols.some((c) => c.toLowerCase() === colorLabel.toLowerCase());
      });

      addItem({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: matchImg?.url ?? getCoverImage(images),
        priceInPaisa: itemPrice,
        quantity: qty,
        selectedVariants: comboVariants,
      });
    }
    setMultiColorQty({});
    setMultiColorMode(false);
    openCart();
  }

  const totalMultiSelected = Object.values(multiColorQty).reduce((s, q) => s + q, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
      {/* ── IMAGES + ZOOM ───────────────────────────────────────────── */}
      <ProductImages
        images={images}
        productName={product.name}
        selectedColor={selectedColor}
        onSelectColor={colorGroup ? handleSelectColorFromImage : undefined}
      />

      {/* ── PRODUCT INFO ────────────────────────────────────────────── */}
      <div>
        <div className="flex flex-wrap gap-2 mb-3">
          {savingsPct >= 10 && <span className="badge-sale">-{savingsPct}% OFF</span>}
          {product.totalSales > 100 && <span className="badge-hot">BESTSELLER</span>}
          {isLowStock && <span className="badge-low">Only {product.stock} left</span>}
        </div>

        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="font-display font-extrabold text-3xl md:text-4xl text-brand leading-tight">
            {product.name}
          </h1>
          <WishlistButton productId={product.id} className="w-10 h-10 shrink-0 shadow-sm" iconSize="w-5 h-5" />
        </div>

        {headerMeta}

        {/* Live Price */}
        <div className="flex items-baseline gap-3 mb-2">
          <span className="font-sans font-extrabold text-3xl text-brand">
            {formatPrice(effectivePrice)}
          </span>
          {comparePrice && comparePrice > effectivePrice && (
            <span className="text-lg text-muted line-through font-medium">
              {formatPrice(comparePrice)}
            </span>
          )}
          {variantModifierPaisa !== 0 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent">
              {variantModifierPaisa > 0 ? "+" : "-"}
              {formatPrice(Math.abs(variantModifierPaisa))} for {selectedColor || "option"}
            </span>
          )}
        </div>
        {savings > 0 && (
          <p className="text-sm font-bold text-success mb-4">
            You save {formatPrice(savings)}!
          </p>
        )}
        <p className="text-xs text-muted mb-5">Inclusive of all taxes</p>

        {/* Free shipping bar */}
        {!isOutOfStock && (
          <div className="space-y-2 mb-5">
            <div className="flex items-center gap-2 bg-success/8 border border-success/20 rounded-xl px-4 py-2.5">
              <Truck className="w-4 h-4 text-success shrink-0" />
              <span className="text-xs font-bold text-success">
                {deliveryFeeRs === 0 || freeShippingThresholdRs === 0
                  ? "FREE Delivery Storewide — Zero shipping charges today!"
                  : hasFreeShippingDeal
                  ? `FREE Delivery unlocked on this deal (Save Rs. ${deliveryFeeRs})!`
                  : effectivePrice >= freeShippingThresholdRs * 100
                  ? `FREE delivery unlocked (Save Rs. ${deliveryFeeRs})!`
                  : `Add ${formatPrice(freeShippingThresholdRs * 100 - effectivePrice)} more to unlock FREE delivery (Save Rs. ${deliveryFeeRs})`}
              </span>
            </div>
          </div>
        )}

        {/* Variants */}
        {variants.length > 0 && (
          <div className="space-y-3">
            {colorGroup && colorGroup.options.length > 1 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setMultiColorMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {multiColorMode ? "Single color mode" : "Select multiple colors"}
                </button>
              </div>
            )}

            {!multiColorMode ? (
              <VariantSelector
                variants={variants}
                selected={selectedVariants}
                onSelect={setSelectedVariants}
                trackStock={product.trackStock}
              />
            ) : (
              <div className="space-y-3 mb-5 p-3.5 rounded-xl border border-border bg-surface">
                <p className="text-xs font-bold text-brand">
                  Choose quantities for multiple colors:
                </p>
                <div className="space-y-2">
                  {colorGroup?.options.map((opt) => {
                    const qty = multiColorQty[opt.label] ?? 0;
                    const optPrice = Math.max(0, product.basePriceInPaisa + Number(opt.priceModifier ?? 0));
                    const out = product.trackStock && opt.stock === 0;
                    return (
                      <div
                        key={opt.label}
                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-card-bg border border-border"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: opt.label.toLowerCase() }}
                          />
                          <span className="text-xs font-bold truncate">{opt.label}</span>
                          <span className="text-[11px] text-muted font-semibold">
                            {formatPrice(optPrice)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={out || qty <= 0}
                            onClick={() =>
                              setMultiColorQty((p) => ({
                                ...p,
                                [opt.label]: Math.max(0, (p[opt.label] ?? 0) - 1),
                              }))
                            }
                            className="w-7 h-7 rounded-lg border border-border bg-surface font-bold text-xs disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-xs font-bold">{qty}</span>
                          <button
                            type="button"
                            disabled={out}
                            onClick={() =>
                              setMultiColorQty((p) => ({
                                ...p,
                                [opt.label]: (p[opt.label] ?? 0) + 1,
                              }))
                            }
                            className="w-7 h-7 rounded-lg border border-border bg-surface font-bold text-xs disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scarcity */}
        {isLowStock && (
          <div className="flex items-center gap-2 mb-4">
            <div className="scarcity-dot" />
            <span className="text-sm font-bold text-danger">
              Only {product.stock} left — order soon!
            </span>
          </div>
        )}

        {/* Add to Cart */}
        <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2.5 sm:gap-3 mb-5">
          {!multiColorMode && !isOutOfStock && (
            <div className="flex items-center border border-border rounded-xl bg-surface shrink-0 h-11 sm:h-auto">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full flex items-center justify-center text-muted hover:text-text font-bold text-base transition-colors"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQuantity((q) =>
                    product.trackStock ? Math.min(Math.max(1, product.stock), q + 1) : q + 1
                  )
                }
                className="w-10 h-full flex items-center justify-center text-muted hover:text-text font-bold text-base transition-colors"
              >
                +
              </button>
            </div>
          )}

          {multiColorMode && colorGroup ? (
            <button
              type="button"
              disabled={isOutOfStock || totalMultiSelected === 0}
              onClick={handleAddMultiColors}
              className="flex-1 btn-primary py-3 sm:py-3.5 text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 disabled:opacity-40 min-w-0"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Add {totalMultiSelected > 0 ? `${totalMultiSelected} Selected` : "Colors"} to Cart
              </span>
            </button>
          ) : (
            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                priceInPaisa: effectivePrice,
                imageUrl: activeImageUrl,
              }}
              quantity={quantity}
              selectedVariants={selectedVariants}
              disabled={isOutOfStock}
              size="lg"
              className="flex-1 min-w-[160px]"
            />
          )}
        </div>

        {afterActions}

        {/* Sticky mobile Add-to-Cart bar */}
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          <div className="min-w-0">
            <div className="text-[11px] text-muted truncate">{product.name}</div>
            <div className="font-display font-extrabold text-base text-brand leading-tight">
              {formatPrice(effectivePrice)}
            </div>
          </div>
          {multiColorMode && colorGroup ? (
            <button
              type="button"
              disabled={isOutOfStock || totalMultiSelected === 0}
              onClick={handleAddMultiColors}
              className="btn-primary px-4 py-2.5 text-xs rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-40 shrink-0"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              Add {totalMultiSelected > 0 ? totalMultiSelected : "Colors"}
            </button>
          ) : (
            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                priceInPaisa: effectivePrice,
                imageUrl: activeImageUrl,
              }}
              quantity={quantity}
              selectedVariants={selectedVariants}
              disabled={isOutOfStock}
              size="md"
              fullWidth={false}
              className="shrink-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
