import Link from "next/link";
import Image from "next/image";
import { formatPrice, discountPercent, getCoverImage } from "@/lib/utils";
import { StarRating } from "@/components/ui/StarRating";
import { AddToCartButton } from "./AddToCartButton";
import { WishlistButton } from "./WishlistButton";
import type { Product } from "@/lib/db/schema";

interface ProductCardProps {
  product: Omit<Product, "costPriceInPaisa">;
  dealPrice?: number; // paisa — if a deal applies
  dealBadge?: string; // e.g. "FREE DELIVERY", "PRO VIP"
  priority?: boolean; // for LCP images
}

export function ProductCard({ product, dealPrice, dealBadge, priority = false }: ProductCardProps) {
  const imgs = (product.images ?? []) as Array<{
    url: string;
    isCover: boolean;
    fit?: "contain" | "cover";
    position?: "center" | "top" | "bottom";
    scale?: number;
  }>;
  const coverItem = imgs.find((i) => i.isCover) ?? imgs[0];
  const coverUrl = getCoverImage(imgs);
  const coverFit = coverItem?.fit ?? "contain";
  const coverPos =
    coverItem?.position === "top"
      ? "object-top"
      : coverItem?.position === "bottom"
      ? "object-bottom"
      : "object-center";
  const coverScale = (coverItem?.scale ?? 100) / 100;
  const displayPrice = dealPrice ?? product.priceInPaisa;
  const comparePrice = dealPrice
    ? product.priceInPaisa
    : product.compareAtPriceInPaisa ?? null;
  const savings = comparePrice
    ? discountPercent(comparePrice, displayPrice)
    : 0;

  const trackStock = product.trackStock !== false;
  const isLowStock = trackStock && product.stock > 0 && product.stock <= product.lowStockThreshold;
  const isOutOfStock = trackStock && product.stock <= 0;

  return (
    <article className="product-card bg-surface rounded-2xl border border-border overflow-hidden group">
      {/* Image */}
      <Link href={`/products/${product.slug}`} className="block relative">
        <div className="relative aspect-square bg-white overflow-hidden">
          <Image
            src={coverUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            style={coverScale !== 1 ? { transform: `scale(${coverScale})` } : undefined}
            className={`${coverPos} ${
              coverFit === "contain" ? "object-contain p-2" : "object-cover"
            } group-hover:scale-105 transition-transform duration-[var(--dur-slow)] [transition-timing-function:var(--ease-out)]`}
            priority={priority}
          />

          {/* Badges top-left */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
            {savings >= 10 && (
              <span className="badge-sale">-{savings}%</span>
            )}
            {isLowStock && !isOutOfStock && (
              <span className="badge-low text-[10px] animate-pulse2">Only {product.stock} left</span>
            )}
            {dealBadge && (
              <span className="badge-hot">{dealBadge}</span>
            )}
            {dealPrice && !savings && !dealBadge && (
              <span className="badge-hot">DEAL</span>
            )}
          </div>
          
          {/* Wishlist Heart top-right */}
          <div className="absolute top-2.5 right-2.5 z-10">
            <WishlistButton productId={product.id} className="w-8 h-8 shadow-sm" iconSize="w-4 h-4" />
          </div>

          {/* Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-card-bg/80 flex items-center justify-center z-20">
              <span className="text-sm font-bold text-muted">Out of Stock</span>
            </div>
          )}
        </div>

      </Link>

      {/* Info */}
      <div className="p-3.5">
        <p className="text-[11px] text-muted uppercase tracking-wide font-medium mb-1 truncate">
          {/* category name injected from parent if available */}
        </p>

        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-semibold text-text leading-snug mb-2 line-clamp-2 hover:text-accent transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Price row */}
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="price-current">{formatPrice(displayPrice)}</span>
          {comparePrice && comparePrice > displayPrice && (
            <span className="price-compare">{formatPrice(comparePrice)}</span>
          )}
          {savings >= 5 && (
            <span className="price-save">Save {formatPrice(comparePrice! - displayPrice)}</span>
          )}
        </div>

        {/* Rating */}
        {product.reviewCount > 0 && (
          <div className="mb-2.5">
            <StarRating
              rating={Number(product.averageRating)}
              count={product.reviewCount}
              size="sm"
            />
          </div>
        )}

        {/* Social proof — psychological trigger */}
        {product.totalSales > 20 && (
          <p className="text-[11px] text-accent font-semibold mb-2.5 bg-accent/5 inline-flex items-center px-2 py-0.5 rounded-full border border-accent/20">
            🔥 {product.totalSales}+ sold
          </p>
        )}

        {/* CTA */}
        <AddToCartButton
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            priceInPaisa: displayPrice,
            imageUrl: coverUrl,
          }}
          disabled={isOutOfStock}
        />
      </div>
    </article>
  );
}
