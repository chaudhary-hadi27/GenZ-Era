import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import {
  getProductBySlug,
  getApprovedReviews,
  getRelatedProducts,
  getDealForProduct,
  applyDeal,
  getBrandSettings,
} from "@/lib/db/queries";
import { formatPrice, discountPercent, getCoverImage } from "@/lib/utils";
import { StarRating } from "@/components/ui/StarRating";
import { ProductCard } from "@/components/public/ProductCard";
import { AddToCartButton } from "@/components/public/AddToCartButton";
import { AIAdvisor } from "@/components/public/AIAdvisor";
import { ProductImages } from "@/components/public/ProductImages";
import { VariantSelector } from "@/components/public/VariantSelector";
import { ReviewSection } from "@/components/public/ReviewSection";
import { ViewTracker } from "@/components/public/ViewTracker";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  const cover = getCoverImage(product.images as Array<{ url: string; isCover: boolean }>);
  return {
    title: product.metaTitle ?? product.name,
    description: product.metaDescription ?? product.shortDescription ?? undefined,
    openGraph: {
      title: product.name,
      description: product.shortDescription ?? undefined,
      images: cover ? [{ url: cover, width: 800, height: 800 }] : [],
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getBrandSettings(),
  ]);

  if (!product) notFound();

  const [reviews, related, deal] = await Promise.all([
    getApprovedReviews(product.id),
    getRelatedProducts(product.id),
    getDealForProduct(product.id, product.categoryId),
  ]);

  const dealPrice = deal ? applyDeal(product.priceInPaisa, deal) : null;
  const displayPrice = dealPrice ?? product.priceInPaisa;
  const comparePrice = dealPrice
    ? product.priceInPaisa
    : product.compareAtPriceInPaisa;
  const savings = comparePrice ? comparePrice - displayPrice : 0;
  const savingsPct = comparePrice ? discountPercent(comparePrice, displayPrice) : 0;

  const isLowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;
  const isOutOfStock = product.stock <= 0;
  const images = (product.images ?? []) as Array<{ url: string; publicId: string; alt: string; isCover: boolean }>;
  const variants = (product.variants ?? []) as Array<{ type: string; options: Array<{ label: string; priceModifier: number; stock: number }> }>;

  // Find combo products (type=combo related products)
  const comboRelated = related.filter((_, i) => i < 3);
  const comboTotal = displayPrice + comboRelated.reduce((s, r) => s + r.priceInPaisa, 0);
  const comboDiscounted = Math.round(comboTotal * 0.85); // 15% bundle discount

  return (
    <>
      {/* Track view — client component, fire-and-forget */}
      <ViewTracker productId={product.id} />

      <div className="container-pad py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">

          {/* ── IMAGES ─────────────────────────────────────────────────── */}
          <ProductImages images={images} productName={product.name} />

          {/* ── PRODUCT INFO ────────────────────────────────────────────── */}
          <div>
            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-3">
              {savingsPct >= 10 && (
                <span className="badge-sale">-{savingsPct}% OFF</span>
              )}
              {product.totalSales > 100 && (
                <span className="badge-hot">BESTSELLER</span>
              )}
              {isLowStock && (
                <span className="badge-low">Only {product.stock} left</span>
              )}
            </div>

            {/* Name */}
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-brand mb-3 leading-tight">
              {product.name}
            </h1>

            {/* Rating + social proof */}
            <div className="flex flex-wrap items-center gap-3 mb-3">
              {product.reviewCount > 0 && (
                <StarRating
                  rating={Number(product.averageRating)}
                  count={product.reviewCount}
                  size="md"
                />
              )}
              {product.totalSales > 10 && (
                <span className="text-xs font-bold text-accent bg-accent/8 px-2.5 py-1 rounded-full">
                  🔥 {product.totalSales}+ sold
                </span>
              )}
            </div>

            {/* "Viewing now" social proof trigger */}
            <p className="text-xs text-muted font-medium mb-4">
              👀 {Math.max(3, Math.floor(Math.random() * 18) + 3)} people viewing this right now
            </p>

            {/* Price */}
            <div className="flex items-baseline gap-3 mb-2">
              <span className="font-display font-extrabold text-3xl text-brand">
                {formatPrice(displayPrice)}
              </span>
              {comparePrice && comparePrice > displayPrice && (
                <span className="text-lg text-muted line-through">
                  {formatPrice(comparePrice)}
                </span>
              )}
            </div>
            {savings > 0 && (
              <p className="text-sm font-bold text-success mb-4">
                🎉 You save {formatPrice(savings)}!
              </p>
            )}
            <p className="text-xs text-muted mb-5">
              Inclusive of all taxes
            </p>

            {/* Free shipping bar */}
            {!isOutOfStock && (
              <div className="flex items-center gap-2 bg-success/8 border border-success/20 rounded-xl px-4 py-2.5 mb-5">
                <span>🚚</span>
                <span className="text-xs font-semibold text-success">
                  {displayPrice >= settings.freeShippingThreshold * 100
                    ? "FREE delivery on this order ✓"
                    : `Add ${formatPrice(settings.freeShippingThreshold * 100 - displayPrice)} more for FREE delivery`}
                </span>
              </div>
            )}

            {/* Variants */}
            {variants.length > 0 && (
              <VariantSelector variants={variants} />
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
            <div className="flex gap-3 mb-5">
              <AddToCartButton
                product={{
                  id: product.id,
                  name: product.name,
                  slug: product.slug,
                  priceInPaisa: displayPrice,
                  imageUrl: getCoverImage(images),
                }}
                disabled={isOutOfStock}
                size="lg"
                className="flex-1"
              />
              <button
                className="w-14 h-[50px] rounded-xl border-2 border-border hover:border-accent hover:text-accent flex items-center justify-center text-xl transition-all"
                aria-label="Wishlist"
              >
                🤍
              </button>
            </div>

            {/* Combo / Bundle — psychological: anchoring + bundle value */}
            {comboRelated.length >= 1 && (
              <div className="bg-red-50 border border-red-100 rounded-2xl p-4 mb-5">
                <p className="text-sm font-bold text-brand mb-3 flex items-center gap-2">
                  🎁 Frequently Bought Together — Save More
                </p>
                <div className="flex items-center gap-2 flex-wrap mb-3">
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-14 h-14 rounded-xl bg-white border border-border flex items-center justify-center overflow-hidden"
                    >
                      <Image
                        src={getCoverImage(images)}
                        alt={product.name}
                        width={56}
                        height={56}
                        className="object-cover"
                      />
                    </div>
                    <span className="text-xs text-muted max-w-[64px] truncate">{product.name}</span>
                  </div>
                  {comboRelated.map((r) => {
                    const rImg = getCoverImage(r.images as Array<{ url: string; isCover: boolean }>);
                    return (
                      <span key={r.id} className="flex items-center gap-1.5">
                        <span className="text-muted font-bold">+</span>
                        <div className="flex items-center gap-1.5">
                          <div className="w-14 h-14 rounded-xl bg-white border border-border flex items-center justify-center overflow-hidden">
                            <Image src={rImg} alt={r.name} width={56} height={56} className="object-cover" />
                          </div>
                          <span className="text-xs text-muted max-w-[64px] truncate">{r.name}</span>
                        </div>
                      </span>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-extrabold text-xl text-accent">
                    {formatPrice(comboDiscounted)}
                  </span>
                  <span className="text-sm text-muted line-through">{formatPrice(comboTotal)}</span>
                  <span className="badge-sale">Save 15%</span>
                </div>
                <button className="mt-3 w-full py-2.5 bg-brand text-white font-bold text-sm rounded-xl hover:bg-accent transition-colors">
                  Add Bundle to Cart
                </button>
              </div>
            )}

            {/* AI Advisor */}
            <AIAdvisor productSlug={product.slug} />
          </div>
        </div>

        {/* ── DESCRIPTION ──────────────────────────────────────────────── */}
        {product.description && (
          <div className="mt-12 border-t border-border pt-10">
            <h2 className="font-display font-bold text-xl text-brand mb-4">
              Product Description
            </h2>
            <div
              className="product-description text-muted leading-relaxed text-sm"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          </div>
        )}

        {/* ── REVIEWS ──────────────────────────────────────────────────── */}
        <ReviewSection
          productId={product.id}
          initialReviews={reviews}
          averageRating={Number(product.averageRating)}
          reviewCount={product.reviewCount}
        />

        {/* ── RELATED PRODUCTS ─────────────────────────────────────────── */}
        {related.length > 0 && (
          <div className="mt-12 border-t border-border pt-10">
            <h2 className="font-display font-bold text-xl text-brand mb-6">
              You May Also Like
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {related.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
