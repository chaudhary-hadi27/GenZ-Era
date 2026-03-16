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
import { formatPrice } from "@/lib/utils";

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
  const [settings, categories, featuredProducts, trendingProducts, deals] =
    await Promise.all([
      getBrandSettings(),
      getActiveCategories(),
      getProducts({ featured: true, limit: 4, sortBy: "sales" }),
      getTrendingProducts(8),
      getActiveDeals(),
    ]);

  // Find the nearest-expiring active deal for countdown
  const flashDeal = deals.find((d) => d.endsAt);

  return (
    <>
      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[520px] flex items-center overflow-hidden bg-brand">
        {/* Background media */}
        {settings.heroType === "video" && settings.heroMediaUrl ? (
          <video
            src={settings.heroMediaUrl}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
        ) : settings.heroMediaUrl ? (
          <Image
            src={settings.heroMediaUrl}
            alt="Hero"
            fill
            priority
            className="object-cover opacity-40"
            sizes="100vw"
          />
        ) : null}

        {/* Gradient overlays for depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand via-brand/80 to-transparent" />
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ background: `radial-gradient(circle, ${settings.accentColor}, transparent)` }}
        />

        <div className="container-pad relative z-10 py-16 lg:py-20">
          <div className="max-w-xl">
            {/* Badge */}
            <div
              className="inline-flex items-center gap-2 border rounded-full px-4 py-1.5 text-xs font-bold mb-5"
              style={{
                borderColor: `${settings.accentColor}40`,
                background: `${settings.accentColor}15`,
                color: settings.accentColor,
              }}
            >
              🔥 New Arrivals 2026
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-white leading-tight mb-4">
              {settings.heroTitle || (
                <>
                  Discover <span style={{ color: settings.accentColor }}>Premium</span> Products Made For You
                </>
              )}
            </h1>

            <p className="text-white/60 text-base sm:text-lg mb-8 leading-relaxed">
              {settings.heroSubtitle ||
                "Exclusive deals, fast delivery across Pakistan. Your satisfaction is our guarantee."}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-white text-base transition-all hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${settings.accentColor}, #ff6b35)`,
                  boxShadow: `0 4px 20px ${settings.accentColor}40`,
                }}
              >
                {settings.heroCtaText ?? "Shop Now"} →
              </Link>
              <Link
                href="/products?deals=true"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-white text-base border border-white/20 bg-white/8 hover:bg-white/12 transition-all"
              >
                View Deals
              </Link>
            </div>
          </div>
        </div>

        {/* Hero stats — social proof */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-4 z-10">
          {[
            { icon: "📦", num: "50K+", label: "Orders Delivered" },
            { icon: "⭐", num: "4.9/5", label: "Customer Rating" },
            { icon: "🚀", num: "24hr", label: "Fast Delivery" },
          ].map((s) => (
            <div
              key={s.label}
              className="flex items-center gap-3 border border-white/10 rounded-2xl px-5 py-3.5 backdrop-blur-sm"
              style={{ background: "rgba(255,255,255,0.06)" }}
            >
              <span className="text-2xl">{s.icon}</span>
              <div>
                <div className="font-display font-bold text-white text-lg leading-none">
                  {s.num}
                </div>
                <div className="text-white/50 text-xs mt-0.5">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TRUST STRIP ─────────────────────────────────────────────────── */}
      <section className="bg-white border-b border-border">
        <div className="container-pad py-4">
          <div className="flex flex-wrap justify-center gap-6 sm:gap-10">
            {[
              { icon: "🚚", title: `Free Delivery over ${formatPrice(settings.freeShippingThreshold * 100)}`, sub: "Across Pakistan" },
              { icon: "🔒", title: "Secure Payment", sub: "100% safe & encrypted" },
              { icon: "✅", title: "Authentic Products", sub: "Quality guaranteed" },
              { icon: "🔄", title: "Easy Returns", sub: "7-day return policy" },
            ].map((t) => (
              <div key={t.title} className="flex items-center gap-3">
                <span className="text-xl">{t.icon}</span>
                <div>
                  <div className="text-sm font-bold text-text">{t.title}</div>
                  <div className="text-xs text-muted">{t.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ──────────────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="py-12 bg-surface">
          <div className="container-pad">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="section-label">Browse</span>
                <h2 className="font-display font-bold text-2xl text-brand">
                  Shop by Category
                </h2>
              </div>
              <Link
                href="/products"
                className="text-sm font-semibold text-accent hover:underline"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?categoryId=${cat.id}`}
                  className="group flex flex-col items-center p-4 bg-white rounded-2xl border-2 border-transparent hover:border-accent transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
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
                    <div className="w-12 h-12 mb-3 bg-accent/10 rounded-xl flex items-center justify-center text-2xl">
                      🛍️
                    </div>
                  )}
                  <span className="text-xs font-semibold text-text text-center group-hover:text-accent transition-colors">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FLASH DEALS ─────────────────────────────────────────────────── */}
      {flashDeal && featuredProducts.length > 0 && (
        <section className="py-12 bg-white">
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
                <span className="section-label">🤖 Curated For You</span>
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
              className="text-xs text-muted bg-white border border-border rounded-xl px-4 py-2.5 mb-5 flex items-center gap-2"
            >
              🤖{" "}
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

      {/* ── SURVEY ──────────────────────────────────────────────────────── */}
      <section
        className="py-10"
        style={{ background: `linear-gradient(135deg, ${settings.primaryColor}, #1a1a2e)` }}
      >
        <div className="container-pad max-w-2xl text-center">
          <div className="text-4xl mb-3">💬</div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-2">
            Help Us Serve You Better
          </h2>
          <p className="text-white/60 mb-8 text-base">
            Takes 30 seconds. Your feedback shapes our next collection.
          </p>
          <SurveyForm />
        </div>
      </section>
    </>
  );
}
