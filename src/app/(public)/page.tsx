import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  getBrandSettings,
  getActiveCategories,
  getProducts,
  getTrendingProducts,
  getActiveDeals,
} from "@/lib/db/queries";
import { ProductCard } from "@/components/public/ProductCard";
import { CountdownTimer } from "@/components/public/CountdownTimer";
import { SurveyForm } from "@/components/public/SurveyForm";
import { TrustStrip, Icons } from "@/components/public/TrustStrip";
import { BroMemberHome } from "@/components/public/BroMemberHome";
import { MarketingModules } from "@/components/public/MarketingModules";
import { CategoryScroll } from "@/components/public/CategoryScroll";
import { HeroBanner } from "@/components/public/HeroBanner";
import { formatPrice } from "@/lib/utils";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

// Revalidate homepage every 60 seconds — fresh deals without full SSR cost
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getBrandSettings();
  return {
    title: `${s.name} — Pakistan's Trusted Online Store`,
    description: `Shop the best products at ${s.name}. Fast delivery across Pakistan.`,
  };
}

export default async function HomePage() {
  const [settings, categories, featuredProducts, trendingProducts, deals, ordersStat] =
    await Promise.all([
      getBrandSettings(),
      getActiveCategories(),
      getProducts({ featured: true, limit: 4, sortBy: "sales" }),
      getTrendingProducts(8),
      getActiveDeals(),
      db.select({ count: sql<number>`count(*)::int` }).from(orders),
    ]);

  // Find the nearest-expiring active deal for countdown
  const flashDeal = deals.find((d) => d.endsAt);
  const totalOrders = ordersStat[0]?.count ?? 0;
  const displayOrders = totalOrders;

  return (
    <>
      <HeroBanner
        heroType={settings.heroType}
        heroMediaUrl={settings.heroMediaUrl}
        heroTitle={settings.heroTitle}
        heroSubtitle={settings.heroSubtitle}
        heroCtaText={settings.heroCtaText}
        primaryColor={settings.primaryColor}
        accentColor={settings.accentColor}
        config={settings.heroProductConfig}
        testimonial={settings.heroTestimonial}
      />


      {/* ── CATEGORIES ──────────────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="py-12 bg-surface">
          <div className="container-pad">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="section-label">Top Picks</span>
                <h2 className="font-display font-bold text-2xl text-brand">
                  Grab What You Need
                </h2>
              </div>
              <Link
                href="/products"
                className="text-sm font-semibold text-accent hover:underline"
              >
                View All →
              </Link>
            </div>

            <CategoryScroll>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?categoryId=${cat.id}`}
                  className="group flex flex-col items-center p-4 bg-card-bg rounded-2xl border-2 border-transparent hover:border-accent transition-all duration-200 hover:-translate-y-1 hover:shadow-md min-w-[110px] sm:min-w-[140px] lg:min-w-[160px] snap-start"
                >
                  {cat.imageUrl ? (
                    <div className="relative w-12 h-12 mb-3">
                      <Image
                        src={cat.imageUrl}
                        alt={cat.name}
                        fill
                        className="object-contain"
                        sizes="48px"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 mb-3 bg-accent/10 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                      🛍️
                    </div>
                  )}
                  <span className="text-xs font-semibold text-text text-center group-hover:text-accent transition-colors">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </CategoryScroll>
          </div>
        </section>
      )}


      {/* ── FLASH DEALS ─────────────────────────────────────────────────── */}
      {flashDeal && featuredProducts.length > 0 && (
        <section className="py-12 bg-card-bg">
          <div className="container-pad">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <span className="section-label">⚡ Limited Time</span>
                <h2 className="font-display font-bold text-2xl text-brand">
                  Flash Deals
                </h2>
              </div>
              {/* Live countdown */}
              {flashDeal.endsAt && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted font-medium">Ends in</span>
                  <CountdownTimer endsAt={flashDeal.endsAt.toISOString()} />
                </div>
              )}
              <Link
                href="/products?deals=true"
                className="text-sm font-semibold text-accent hover:underline"
              >
                All Deals →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {featuredProducts.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 2} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── TRENDING / AI-CURATED ───────────────────────────────────────── */}
      {trendingProducts.length > 0 && (
        <section className="py-12 bg-surface">
          <div className="container-pad">
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-2xl text-brand">
                  Trending Now
                </h2>
              </div>
              <Link
                href="/products?sortBy=sales"
                className="text-sm font-semibold text-accent hover:underline"
              >
                View All →
              </Link>
            </div>

            <div
              className="text-xs text-muted bg-card-bg border border-border rounded-xl px-4 py-2.5 mb-5 flex items-center gap-2"
            >
              😍{" "}
              <span>
                <strong className="text-text">Personalized</strong> — Based on
                what customers in Pakistan love most right now
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {trendingProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── MARKETING MODULES ────────────────────────────────────────────── */}
      <MarketingModules
        modules={settings.marketingModules as any[]}
        brandName={settings.name}
        whatsappGroupLink={settings.whatsappGroupLink}
        whatsappCommunityLink={settings.whatsappCommunityLink}
      />

      {/* ── TRUST/SOCIAL PROOF SECTION ───────────────────────────────────── */}
      {settings.trustAvatars && settings.trustAvatars.length > 0 && (
        <section className="py-16 md:py-24 bg-card-bg border-t border-border/10 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />
          <div className="container-pad">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              {/* Left Column: Text */}
              <div className="space-y-4 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-1 text-[#ffb800] text-xl animate-pulse">
                  ★★★★★
                </div>
                <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl text-brand leading-[1.1] tracking-tight">
                  Join {settings.trustAvatars.length * 500}+ <br className="hidden md:inline" />
                  Happy Customers
                </h2>
                <p className="text-muted text-sm sm:text-base max-w-md mx-auto md:mx-0 font-medium leading-relaxed">
                  Experience premium quality products and seamless delivery services loved by thousands across Pakistan. Our community grows stronger every day.
                </p>
              </div>

              {/* Right Column: Dynamic Larger Avatar Gallery */}
              <div className="flex justify-center md:justify-end items-center relative">
                <div className="flex -space-x-6 md:-space-x-8 hover:-space-x-3 md:hover:-space-x-4 transition-all duration-500 ease-out cursor-pointer p-4">
                  {settings.trustAvatars.map((av, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full border-4 sm:border-[6px] border-surface overflow-hidden bg-white/10 shadow-2xl transition-all duration-300 hover:scale-115 hover:-translate-y-2 hover:z-30 z-10"
                      style={{
                        transform: `rotate(${(idx % 2 === 0 ? 3 : -3) * (idx + 1)}deg)`
                      }}
                    >
                      <Image src={av.url} alt="Trusted User" fill className="object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── SURVEY ──────────────────────────────────────────────────────── */}
      <section
        className="py-4 md:py-8 bg-[#f1f5f9] border-t border-brand/5 relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand/5 rounded-full blur-3xl -ml-48 -mt-48" />

        <div className="container-pad max-w-2xl text-center relative z-10">
          <div className="inline-flex items-center justify-center w-8 h-8 md:w-10 md:h-10 bg-card-bg rounded-xl shadow-sm border border-border mb-2.5 md:mb-3 text-sm md:text-lg">
            💬
          </div>
          <h2 className="font-display font-black text-lg sm:text-2xl text-brand mb-1.5 md:mb-2">
            Help Us Serve You Better
          </h2>
          <p className="text-muted mb-4 md:mb-6 text-xs md:text-sm font-medium leading-relaxed">
            Takes 30 seconds. Your feedback shapes our next exclusive collection.
          </p>
          <div className="bg-card-bg p-2 rounded-3xl shadow-xl shadow-brand/5 border border-border">
            <SurveyForm />
          </div>
        </div>
      </section>
    </>
  );
}
