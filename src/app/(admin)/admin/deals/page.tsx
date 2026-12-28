import Link from "next/link";
import { Banknote, Tag, Ticket } from "lucide-react";
import { db } from "@/lib/db";
import { deals, coupons, categories, products } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatPrice } from "@/lib/utils";
import { DealFormClient } from "@/components/admin/DealFormClient";
import { CouponFormClient } from "@/components/admin/CouponFormClient";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { CatalogSectionTabs } from "@/components/admin/ui/CatalogSectionTabs";

export const revalidate = 0; // always fresh for admin dashboard

export default async function AdminDealsPage({
  searchParams,
}: {
  searchParams: Promise<{ dealStatus?: string }>;
}) {
  const params = await searchParams;
  const dealStatus = params?.dealStatus ?? "all";

  const [allDeals, allCoupons, allCategories, allProducts] = await Promise.all([
    db.select().from(deals).orderBy(desc(deals.createdAt)).limit(50),
    db.select().from(coupons).orderBy(desc(coupons.createdAt)).limit(50),
    db.select().from(categories).where(eq(categories.isActive, true)),
    db.select().from(products).where(eq(products.isActive, true)),
  ]);

  const now = new Date();
  const activeDeals = allDeals.filter(
    (d) => d.isActive && d.startsAt <= now && (!d.endsAt || d.endsAt > now)
  );
  const filteredDeals = allDeals.filter((d) => {
    const active = d.isActive && d.startsAt <= now && (!d.endsAt || d.endsAt > now);
    if (dealStatus === "active") return active;
    if (dealStatus === "inactive") return !active;
    return true;
  });

  return (
    <div className="p-3 sm:p-4 md:p-8 space-y-6 md:space-y-8">
      <CatalogSectionTabs />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-brand">Deals &amp; Coupon Engine</h1>
          <p className="text-muted text-xs sm:text-sm mt-1">Create automated sales, bundles, and promo codes</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <DealFormClient categories={allCategories} products={allProducts} />
          <CouponFormClient />
        </div>
      </div>

      {/* Shared stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="Active Deals"
          value={activeDeals.length}
          icon={Tag}
          tone="success"
          href="/admin/deals?dealStatus=active"
          active={dealStatus === "active"}
        />
        <MetricCard
          label="Total Coupons"
          value={allCoupons.length}
          icon={Ticket}
          tone="accent"
        />
        <MetricCard
          label="Revenue from Deals"
          value={formatPrice(allDeals.reduce((s, d) => s + d.revenueGenerated, 0))}
          icon={Banknote}
        />
      </div>

      {/* Deals table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-base text-brand">All Deals ({filteredDeals.length})</h2>
          <div className="inline-flex flex-wrap rounded-xl bg-glass border border-border p-0.5 text-xs font-semibold">
            {(["all", "active", "inactive"] as const).map((st) => (
              <Link
                key={st}
                href={st === "all" ? "/admin/deals" : `/admin/deals?dealStatus=${st}`}
                className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                  dealStatus === st ? "bg-accent text-white" : "text-muted hover:text-text"
                }`}
              >
                {st}
              </Link>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Deal Name</th>
                <th>Type</th>
                <th>Value</th>
                <th>Scope</th>
                <th>Schedule</th>
                <th>Revenue</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-muted">
                    No deals match this filter.
                  </td>
                </tr>
              ) : (
                filteredDeals.map((d) => {
                  const isActive =
                    d.isActive && d.startsAt <= now && (!d.endsAt || d.endsAt > now);
                  return (
                    <tr key={d.id}>
                      <td className="font-semibold">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{d.name}</span>
                          {d.proOnly && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              PRO ONLY
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-sm capitalize text-muted">{d.type}</td>
                      <td className="font-bold text-accent">
                        {d.type === "percentage" ? `${d.value}% OFF` : formatPrice(d.value)}
                      </td>
                      <td className="text-sm capitalize text-muted">
                        {d.scope}
                        {d.scope === "category" && d.categoryId && (
                          <div className="text-[10px] text-muted-fg font-mono">
                            Category UUID
                          </div>
                        )}
                        {d.scope === "products" && d.productIds && (
                          <div className="text-[10px] text-muted-fg font-mono">
                            {d.productIds.length} Products
                          </div>
                        )}
                      </td>
                      <td className="text-xs text-muted">
                        <div>{d.startsAt.toLocaleDateString()}</div>
                        {d.endsAt && <div>→ {d.endsAt.toLocaleDateString()}</div>}
                        {!d.endsAt && <div className="text-success">No end date</div>}
                      </td>
                      <td className="font-bold text-success text-sm">
                        {formatPrice(d.revenueGenerated)}
                      </td>
                      <td>
                        <span className={isActive ? "pill-delivered" : "pill-pending"}>
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <DealFormClient
                          deal={d as unknown as React.ComponentProps<typeof DealFormClient>["deal"]}
                          categories={allCategories}
                          products={allProducts}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coupons table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-bold text-base text-brand">Coupon Codes ({allCoupons.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Used / Limit</th>
                <th>Expires</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {allCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-muted">
                    No coupons yet.
                  </td>
                </tr>
              ) : (
                allCoupons.map((c) => {
                  const expired = c.expiresAt && c.expiresAt < now;
                  const limitReached = c.usageLimit && c.usedCount >= c.usageLimit;
                  return (
                    <tr key={c.id}>
                      <td>
                        <code className="bg-brand text-white text-xs font-bold px-2.5 py-1 rounded-lg tracking-wide">
                          {c.code}
                        </code>
                      </td>
                      <td className="text-sm capitalize text-muted">
                        {c.type.replace("_", " ")}
                      </td>
                      <td className="font-bold text-accent text-sm">
                        {c.type === "percentage" || c.type === "first_order"
                          ? `${c.value}% OFF`
                          : c.type === "free_shipping"
                          ? "Free Shipping"
                          : formatPrice(c.value)}
                      </td>
                      <td className="text-sm">
                        {c.usedCount} / {c.usageLimit ?? "∞"}
                      </td>
                      <td className="text-xs text-muted">
                        {c.expiresAt
                          ? c.expiresAt.toLocaleDateString()
                          : "Never"}
                      </td>
                      <td>
                        <span
                          className={
                            !c.isActive || expired || limitReached
                              ? "pill-cancelled"
                              : c.type === "pro_only"
                              ? "pill-processing"
                              : "pill-delivered"
                          }
                        >
                          {!c.isActive
                            ? "Disabled"
                            : expired
                            ? "Expired"
                            : limitReached
                            ? "Limit Reached"
                            : c.type === "pro_only"
                            ? "Pro Only"
                            : "Active"}
                        </span>
                      </td>
                      <td className="text-right">
                        <CouponFormClient
                          coupon={c as unknown as React.ComponentProps<typeof CouponFormClient>["coupon"]}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
