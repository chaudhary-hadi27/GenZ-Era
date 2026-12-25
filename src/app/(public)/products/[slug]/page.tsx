import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { Crown } from "lucide-react";
import { authOptions } from "@/lib/auth";
import {
  getProductBySlug,
  getApprovedReviews,
  getRelatedProducts,
  getDealForProduct,
  applyDeal,
  getBrandSettings,
} from "@/lib/db/queries";
import { formatPrice, discountPercent, getCoverImage } from "@/lib/utils";
import { sanitizeHtmlContent, safeJsonLd } from "@/lib/sanitize";
import { Skeleton } from "@/components/ui/Skeleton";
import { StarRating } from "@/components/ui/StarRating";
import { ProductCard } from "@/components/public/ProductCard";
import { AIAdvisor } from "@/components/public/AIAdvisor";
import { ProductCarousel } from "@/components/public/ProductCarousel";
import { ProductPurchaseSection } from "@/components/public/ProductPurchaseSection";
import type { ProductImageItem } from "@/components/public/ProductImages";
import { ReviewSection } from "@/components/public/ReviewSection";
import { ViewTracker } from "@/components/public/ViewTracker";
import { Suspense } from "react";
import { SameCategoryProducts, OtherCategoryProducts } from "@/components/public/CategoryProducts";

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

  const [product, settings, session] = await Promise.all([
    getProductBySlug(slug),
    getBrandSettings(),
    getServerSession(authOptions),
  ]);

  if (!product) notFound();

  const userIsPro = Boolean(session?.user?.isPro);

  const [reviews, related, deal, proDeal] = await Promise.all([
    getApprovedReviews(product.id),
    getRelatedProducts(product.id),
    getDealForProduct(product.id, product.categoryId, userIsPro),
    !userIsPro ? getDealForProduct(product.id, product.categoryId, true) : Promise.resolve(null),
  ]);

  const proExclusiveOffer =
    !userIsPro && proDeal && proDeal.proOnly
      ? applyDeal(product.priceInPaisa, proDeal)
      : null;

  const dealPrice = deal ? applyDeal(product.priceInPaisa, deal) : null;
  const displayPrice = dealPrice ?? product.priceInPaisa;
  const comparePrice = dealPrice
    ? product.priceInPaisa
    : product.compareAtPriceInPaisa;
  const savings = comparePrice ? comparePrice - displayPrice : 0;
  const savingsPct = comparePrice ? discountPercent(comparePrice, displayPrice) : 0;

  const isLowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;
  const isOutOfStock = product.trackStock !== false && product.stock <= 0;
  const images = (product.images ?? []) as Array<{ url: string; publicId: string; alt: string; isCover: boolean; color?: string }>;
  const variants = (product.variants ?? []) as Array<{ type: string; options: Array<{ label: string; priceModifier: number; stock: number }> }>;

  // Find combo products (type=combo related products)
  const comboRelated = related.filter((_, i) => i < 3);
  const comboTotal =
    displayPrice +
    comboRelated.reduce(
      (s: number, r) => s + ((r as { priceInPaisa?: number }).priceInPaisa ?? 0),
      0
    );
  const comboDiscounted = Math.round(comboTotal * 0.85); // 15% bundle discount
  const validUntilDate = proDeal?.endsAt
    ? new Date(proDeal.endsAt).toISOString().split("T")[0]
    : deal?.endsAt
    ? new Date(deal.endsAt).toISOString().split("T")[0]
    : undefined;

  return (
    <>
      {/* Track view — client component, fire-and-forget */}
      <ViewTracker productId={product.id} />

      {/* JSON-LD Product Schema for Google Rich Results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.shortDescription || product.metaDescription || "",
            image: images.map((img) => img.url),
            sku: product.sku || product.id,
            brand: { "@type": "Brand", name: settings.name },
            offers: {
              "@type": "Offer",
              url: `${process.env.NEXT_PUBLIC_APP_URL || "https://localhost:3000"}/products/${product.slug}`,
              priceCurrency: "PKR",
              price: (displayPrice / 100).toFixed(2),
              availability: product.trackStock === false || product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
              ...(comparePrice && comparePrice > displayPrice && validUntilDate
                ? { priceValidUntil: validUntilDate }
                : {}),
            },
            ...(product.reviewCount > 0
              ? {
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: Number(product.averageRating).toFixed(1),
                    reviewCount: product.reviewCount,
                    bestRating: "5",
                    worstRating: "1",
                  },
                }
              : {}),
          }),
        }}
      />

      <div className="container-pad py-8">
        <ProductPurchaseSection
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            basePriceInPaisa: displayPrice,
            comparePriceInPaisa: comparePrice,
            stock: product.stock,
            lowStockThreshold: product.lowStockThreshold,
            trackStock: product.trackStock !== false,
            totalSales: product.totalSales,
            averageRating: Number(product.averageRating),
            reviewCount: product.reviewCount,
          }}
          images={images as ProductImageItem[]}
          variants={variants}
          savingsPct={savingsPct}
          freeShippingThresholdRs={settings.freeShippingThreshold}
          headerMeta={
            <div className="space-y-3 mb-4 pb-4 border-b border-border/50">
              <div className="flex flex-wrap items-center gap-y-2 gap-x-4">
                {product.reviewCount > 0 && (
                  <StarRating
                    rating={Number(product.averageRating)}
                    count={product.reviewCount}
                    size="sm"
                  />
                )}
                {product.totalSales > 10 && (
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-accent bg-accent/8 px-2 py-0.5 rounded-full border border-accent/10">
                      {product.totalSales}+ sold
                    </span>
                  </div>
                )}
              </div>
              {proExclusiveOffer !== null && proExclusiveOffer < displayPrice && (
                <Link
                  href="/membership"
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs hover:border-amber-400 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                    <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                    Pro Price: {formatPrice(proExclusiveOffer)}
                  </span>
                  <span className="font-bold text-accent">Join Pro →</span>
                </Link>
              )}
            </div>
          }
          afterActions={
            <>
              {/* Combo / Bundle */}
              {comboRelated.length >= 1 && (
                <div className="bg-red-50 border border-red-100 rounded-2xl p-4 mb-5">
                  <p className="text-sm font-bold text-brand mb-3 flex items-center gap-2">
                    Frequently Bought Together — Save More
                  </p>
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-14 h-14 rounded-xl bg-white border border-border flex items-center justify-center overflow-hidden">
                        <Image
                          src={getCoverImage(images)}
                          alt={product.name}
                          width={56}
                          height={56}
                          className="object-contain p-1"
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
                              <Image src={rImg} alt={r.name} width={56} height={56} className="object-contain p-1" />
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

              {/* AI Advisor — branded with store name */}
              <AIAdvisor
                productSlug={product.slug}
                brandName={settings.name}
                logoUrl={settings.logoUrl}
                whatsappNumber={settings.whatsappNumber}
              />
            </>
          }
        />

        {/* ── DESCRIPTION ──────────────────────────────────────────────── */}
        {product.description && (
          <div className="mt-12 border-t border-border pt-10">
            <h2 className="font-display font-bold text-xl text-brand mb-4">
              Product Description
            </h2>
            <div
              className="product-description text-muted leading-relaxed text-sm"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(product.description) }}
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

        {/* ── MORE CATEGORY PRODUCTS ───────────────────────────────────── */}
        {product.categoryId && (
          <div className="space-y-4">
            <Suspense fallback={<Skeleton className="h-40 mt-12" />}>
              <SameCategoryProducts categoryId={product.categoryId} productId={product.id} />
            </Suspense>

            <Suspense fallback={<Skeleton className="h-40 mt-12" />}>
              <OtherCategoryProducts categoryId={product.categoryId} />
            </Suspense>
          </div>
        )}

        {/* ── RELATED PRODUCTS ─────────────────────────────────────────── */}
        {related.length > 0 && (
          <div className="mt-12 border-t border-border pt-10">
            <ProductCarousel 
              products={related} 
              title="You May Also Like" 
            />
          </div>
        )}
      </div>
    </>
  );
}
