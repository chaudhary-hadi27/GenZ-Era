import {
  CheckCircle2,
  CreditCard,
  DollarSign,
  Eye,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import {
  getConversionFunnel,
  getFinancialSheetData,
  getSalesReportData,
  getTopProducts,
} from "@/lib/db/queries";
import { computePercentDelta } from "@/lib/reports";
import { formatPrice } from "@/lib/utils";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { SalesTrendChart } from "@/components/admin/charts/SalesTrendChart";
import { BreakdownList } from "@/components/admin/charts/BreakdownList";
import { FinancialSheetTable } from "@/components/admin/charts/FinancialSheetTable";
import { ExportReportButton } from "@/components/admin/charts/ExportReportButton";
import { AnalyticsTimeframeSelect } from "@/components/admin/charts/AnalyticsTimeframeSelect";

export const revalidate = 30;

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const from = sp?.from;
  const to = sp?.to;
  const isCustom = Boolean(from && to);
  const parsedDays = Number(sp?.days ?? 7);
  const days = [7, 30, 90].includes(parsedDays) ? parsedDays : 7;

  const [topViewed, funnel, report, financialSheet] = await Promise.all([
    getTopProducts(days, 5),
    getConversionFunnel(days),
    isCustom ? getSalesReportData({ from, to }) : getSalesReportData(days),
    getFinancialSheetData(days),
  ]);

  const conversionRate =
    funnel.views > 0 ? `${((funnel.purchase / funnel.views) * 100).toFixed(1)}%` : "0.0%";

  const revenueDelta = computePercentDelta(
    report.currentPeriod.revenuePaisa,
    report.previousPeriod.revenuePaisa
  );
  const ordersDelta = computePercentDelta(
    report.currentPeriod.ordersCount,
    report.previousPeriod.ordersCount
  );

  const funnelSteps = [
    { label: "Product Views", icon: Eye, value: funnel.views, pct: 100 },
    {
      label: "Add to Cart",
      icon: ShoppingCart,
      value: funnel.addToCart,
      pct: funnel.views > 0 ? +((funnel.addToCart / funnel.views) * 100).toFixed(1) : 0,
    },
    {
      label: "Checkout Started",
      icon: CreditCard,
      value: funnel.checkoutStart,
      pct: funnel.views > 0 ? +((funnel.checkoutStart / funnel.views) * 100).toFixed(1) : 0,
    },
    {
      label: "Purchased",
      icon: CheckCircle2,
      value: funnel.purchase,
      pct: funnel.views > 0 ? +((funnel.purchase / funnel.views) * 100).toFixed(1) : 0,
    },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Sales Reports & Analytics"
        description={
          isCustom
            ? `Real store performance from ${from} to ${to}`
            : `Real store performance over the last ${days} days`
        }
        actions={
          <>
            <AnalyticsTimeframeSelect
              days={days}
              isCustom={isCustom}
              from={from}
              to={to}
            />
            <ExportReportButton points={report.dailySeries} days={report.days} />
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          label={`Revenue (${days}d)`}
          value={formatPrice(report.currentPeriod.revenuePaisa)}
          icon={DollarSign}
          delta={revenueDelta}
        />
        <MetricCard
          label={`Orders (${days}d)`}
          value={report.currentPeriod.ordersCount}
          icon={ShoppingBag}
          delta={ordersDelta}
        />
        <MetricCard label={`Product Views (${days}d)`} value={funnel.views} icon={Eye} />
        <MetricCard label="Conversion Rate" value={conversionRate} icon={TrendingUp} />
      </div>

      <SalesTrendChart data={report.dailySeries} title={`Daily Sales & Orders (${days} Days)`} />

      <FinancialSheetTable
        rows={financialSheet.rows}
        summary={financialSheet.summary}
        days={days}
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <BreakdownList
          title="Top Selling Products"
          emptyText="No product sales recorded yet."
          items={report.topSellingProducts.map((p) => ({
            label: p.name,
            valuePaisa: p.priceInPaisa * p.totalSales,
            sublabel: `${p.totalSales} sold`,
          }))}
        />

        <BreakdownList
          title={`Payment Methods (${days}d)`}
          emptyText="No payments in this period yet."
          items={report.paymentBreakdown.map((p) => ({
            label: p.method,
            valuePaisa: p.totalPaisa,
            sublabel: `${p.count} ${p.count === 1 ? "order" : "orders"}`,
          }))}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h2 className="font-bold text-base text-brand">Most Viewed Products ({days}d)</h2>
          {topViewed.length === 0 ? (
            <p className="text-xs text-muted">No product view events recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {topViewed.map((p, i) => {
                const max = topViewed[0]?.views ?? 1;
                const pct = Math.max(4, Math.round((p.views / max) * 100));
                return (
                  <div key={p.productId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-text truncate">
                        {i + 1}. {p.productName}
                      </span>
                      <span className="font-bold text-brand shrink-0">
                        {p.views.toLocaleString()} views
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-glass border border-border/60 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card space-y-4">
          <h2 className="font-bold text-base text-brand">Conversion Funnel ({days}d)</h2>
          <div className="space-y-3">
            {funnelSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.label}
                  className="p-3.5 rounded-xl border border-border bg-glass flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-accent" strokeWidth={1.75} />
                    <div>
                      <div className="text-xs font-bold text-text">{step.label}</div>
                      <div className="text-[11px] text-muted">{step.pct}% of views</div>
                    </div>
                  </div>
                  <div className="font-display font-bold text-lg text-brand">
                    {step.value.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
