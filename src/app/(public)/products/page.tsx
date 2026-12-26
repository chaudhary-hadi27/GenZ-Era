import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { ChevronLeft, ChevronRight, Crown, Flame, Search, Tag, Truck } from "lucide-react";
import { authOptions } from "@/lib/auth";
import {
  applyDeal,
  getActiveCategories,
  getActiveDeals,
  getProducts,
} from "@/lib/db/queries";
import { ProductCard } from "@/components/public/ProductCard";
import { ProductFilters } from "@/components/public/ProductFilters";
import { CountdownTimer } from "@/components/public/CountdownTimer";

export const metadata: Metadata = { title: "All Products" };

interface SearchParams {
  [key: string]: string | string[] | undefined;
  categoryId?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: string;
  page?: string;
  deals?: string;
}

function formatTimeLeft(endsAt: Date | null): string {
  if (!endsAt) return "Limited Time";
  const diffMs = new Date(endsAt).getTime() - Date.now();
  if (diffMs <= 0) return "Ending soon";
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  if (days > 0) return `${days}d ${remHours}h left`;
  if (hours > 0) return `${hours}h left`;
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  return `${mins}m left`;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const isDealsView = sp.deals === "true";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const limit = 24;
  const offset = (page - 1) * limit;

  const [session, categories, allActiveDeals] = await Promise.all([
    getServerSession(authOptions),
    getActiveCategories(),
    getActiveDeals(),
  ]);

  const userIsPro = Boolean(session?.user?.isPro);
  const eligibleDeals = allActiveDeals.filter((d) => !d.proOnly || userIsPro);
  const hasHiddenProDeals = !userIsPro && allActiveDeals.some((d) => d.proOnly);

  // Fetch products (when viewing Deals, fetch up to 100 so we can match deal-targeted items accurately)
  const rawProducts = await getProducts({
    categoryId: sp.categoryId,
    search: sp.search,
    minPaisa: sp.minPrice ? Number(sp.minPrice) * 100 : undefined,
    maxPaisa: sp.maxPrice ? Number(sp.maxPrice) * 100 : undefined,
    sortBy:
      (sp.sortBy as "createdAt" | "price_asc" | "price_desc" | "sales" | "rating") ??
      "createdAt",
    limit: isDealsView ? 100 : limit,
    offset: isDealsView ? 0 : offset,
  });

  function matchDealForProduct(productId: string, categoryId: string | null) {
    const prodDeal = eligibleDeals.find(
      (d) =>
        (d.scope === "products" || d.scope === "combo") &&
        (d.productIds as string[] | null)?.includes(productId)
    );
    if (prodDeal) return prodDeal;
    if (categoryId) {
      const catDeal = eligibleDeals.find(
        (d) => d.scope === "category" && d.categoryId === categoryId
      );
      if (catDeal) return catDeal;
    }
    return eligibleDeals.find((d) => d.scope === "all") ?? null;
  }

  const enrichedProducts = rawProducts
    .map((p) => {
      const deal = matchDealForProduct(p.id, p.categoryId);
      const dealPrice =
        deal && deal.type !== "free_shipping"
          ? applyDeal(p.priceInPaisa, deal)
          : undefined;
      const dealBadge = deal
        ? deal.type === "free_shipping"
          ? "FREE DELIVERY"
          : deal.proOnly
          ? "PRO VIP"
          : undefined
        : undefined;
      return { product: p, deal, dealPrice, dealBadge };
    })
    .filter((item) => (!isDealsView ? true : Boolean(item.deal)));

  const pagedItems = isDealsView
    ? enrichedProducts.slice(offset, offset + limit)
    : enrichedProducts;

  const nearestEndingDeal = eligibleDeals.find((d) => d.endsAt);

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => {
      if (typeof v === "string" && v && k !== "page") params.set(k, v);
    });
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  return (
    <div className="container-pad py-8">
      {/* Deals Banner when on /products?deals=true */}
      {isDealsView && (
        <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-brand to-brand/90 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-amber-300">
              <Flame className="w-3.5 h-3.5" />
              Active Deals &amp; Offers
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              Limited-Time Deals
            </h1>
            <p className="text-xs sm:text-sm text-white/75">
              {eligibleDeals.length > 0
                ? `${eligibleDeals.length} active ${eligibleDeals.length === 1 ? "offer" : "offers"} live right now — grab them before time runs out.`
                : "No public deals are live at the moment. Check back soon!"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {nearestEndingDeal?.endsAt && (
              <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2 flex items-center gap-2.5">
                <span className="text-xs font-semibold text-white/80">Ends in</span>
                <CountdownTimer endsAt={nearestEndingDeal.endsAt.toISOString()} />
              </div>
            )}
            {hasHiddenProDeals && (
              <Link
                href="/membership"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 transition-colors"
              >
                <Crown className="w-3.5 h-3.5" />
                Unlock Inner Circle Pro Deals →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Active Deals Summary Pills (if multiple deals active on Deals page) */}
      {isDealsView && eligibleDeals.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {eligibleDeals.map((d) => (
            <div
              key={d.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-border text-xs"
            >
              {d.type === "free_shipping" ? (
                <Truck className="w-3.5 h-3.5 text-success shrink-0" />
              ) : (
                <Tag className="w-3.5 h-3.5 text-accent shrink-0" />
              )}
              <span className="font-bold text-brand">{d.name}</span>
              <span className="text-muted">· {formatTimeLeft(d.endsAt)}</span>
              {d.proOnly && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                  PRO
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {!isDealsView && (
        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-brand">
              {sp.search
                ? `Search: "${sp.search}"`
                : sp.categoryId
                ? "Category Products"
                : "All Products"}
            </h1>
            <p className="text-muted text-sm mt-1">{pagedItems.length} products found</p>
          </div>
        </div>
      )}

      <ProductFilters
        categories={categories}
        currentSearch={sp as Record<string, string | undefined>}
      />

      <div className="mt-4">
        {pagedItems.length === 0 ? (
          <div className="text-center py-20 bg-surface rounded-2xl border border-dashed border-border">
            <Search className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
            <p className="font-semibold text-text mb-1">
              {isDealsView ? "No active deal items right now" : "No products found"}
            </p>
            <p className="text-sm text-muted mb-4">
              {isDealsView
                ? "Browse our full catalog or check back soon for new offers."
                : "Try adjusting your filters or search terms"}
            </p>
            <Link href="/products" className="btn-secondary text-xs px-4 py-2 inline-block">
              {isDealsView ? "Browse All Products" : "Reset Filters"}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {pagedItems.map(({ product, dealPrice, dealBadge }, i) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  dealPrice={dealPrice}
                  dealBadge={dealBadge}
                  priority={i < 4}
                />
              ))}
            </div>

            {(page > 1 || pagedItems.length === limit) && (
              <div className="flex items-center justify-center gap-3 mt-8">
                {page > 1 && (
                  <Link
                    href={buildPageHref(page - 1)}
                    className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </Link>
                )}
                <span className="text-xs font-semibold text-muted">Page {page}</span>
                {pagedItems.length === limit && (
                  <Link
                    href={buildPageHref(page + 1)}
                    className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
