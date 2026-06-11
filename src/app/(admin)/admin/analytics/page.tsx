import { getTopProducts, getConversionFunnel, getRevenueStats } from "@/lib/db/queries";
import { formatPrice } from "@/lib/utils";

export const revalidate = 30; // refresh every 30s

export default async function AdminAnalyticsPage() {
  const [topProducts, funnel, revenue] = await Promise.all([
    getTopProducts(7, 5),
    getConversionFunnel(7),
    getRevenueStats(),
  ]);

  const conversionRate =
    funnel.views > 0
      ? ((funnel.purchase / funnel.views) * 100).toFixed(1)
      : "0.0";

  const statCards = [
    {
      icon: "👀",
      label: "Product Views",
      value: funnel.views.toLocaleString(),
      change: "+18%",
      up: true,
    },
    {
      icon: "🛒",
      label: "Conversion Rate",
      value: `${conversionRate}%`,
      change: "+0.4%",
      up: true,
    },
    {
      icon: "💰",
      label: "Revenue (Month)",
      value: formatPrice(revenue.month.total),
      change: "+23%",
      up: true,
    },
    {
      icon: "📦",
      label: "Orders (Month)",
      value: revenue.month.count.toLocaleString(),
      change: "+15%",
      up: true,
    },
  ];

  const funnelSteps = [
    { label: "Product Views", icon: "👀", value: funnel.views, pct: 100, color: "#e94560" },
    {
      label: "Add to Cart",
      icon: "🛒",
      value: funnel.addToCart,
      pct: funnel.views > 0 ? +((funnel.addToCart / funnel.views) * 100).toFixed(1) : 0,
      color: "#f97316",
    },
    {
      label: "Checkout Started",
      icon: "💳",
      value: funnel.checkoutStart,
      pct: funnel.views > 0 ? +((funnel.checkoutStart / funnel.views) * 100).toFixed(1) : 0,
      color: "#f59e0b",
    },
    {
      label: "Purchased",
      icon: "✅",
      value: funnel.purchase,
      pct: funnel.views > 0 ? +((funnel.purchase / funnel.views) * 100).toFixed(1) : 0,
      color: "#10b981",
    },
  ];

  return (
    <div className="p-3 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">User Behavior Analytics</h1>
          <p className="text-muted text-xs md:text-sm mt-1">Real-time insights into what your customers want</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <select className="select w-auto text-sm py-2 px-3">
            <option>Last 7 days</option>
            <option>Last 30 days</option>
            <option>This month</option>
          </select>
          <button className="btn-secondary text-sm px-4 py-2">Export CSV</button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        {statCards.map((card) => (
          <div key={card.label} className="card p-3 md:p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-5 bg-accent -translate-y-6 translate-x-6" />
            <div className="text-2xl mb-3">{card.icon}</div>
            <div className="font-display font-extrabold text-2xl text-brand">{card.value}</div>
            <div className="text-sm text-muted mt-0.5">{card.label}</div>
            <div className={`text-xs font-bold mt-1 ${card.up ? "text-success" : "text-accent"}`}>
              {card.up ? "↑" : "↓"} {card.change} vs last period
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 md:gap-6 mb-6">
        {/* Top Products */}
        <div className="card p-4 md:p-6">
          <h2 className="font-bold text-base text-brand mb-4">🔥 Most Viewed Products (7 days)</h2>
          <div className="space-y-3">
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted">No data yet — analytics events will appear here.</p>
            ) : (
              topProducts.map((p, i) => {
                const max = topProducts[0]?.views ?? 1;
                const pct = (p.views / max) * 100;
                return (
                  <div key={p.productId} className="flex items-center gap-3 p-2.5 bg-surface rounded-xl">
                    <span
                      className={`font-display font-extrabold text-xl w-7 text-center ${
                        i < 3 ? "text-accent" : "text-muted"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate">{p.productName}</div>
                      <div className="h-1.5 mt-1.5 rounded-full bg-border overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-accent to-orange-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <span className="font-display font-bold text-sm text-brand shrink-0">
                      {p.views.toLocaleString()}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="card p-4 md:p-6">
          <h2 className="font-bold text-base text-brand mb-4">📉 Conversion Funnel</h2>
          <div className="space-y-3">
            {funnelSteps.map((step) => (
              <div
                key={step.label}
                className="rounded-xl p-4 border-l-4"
                style={{
                  borderColor: step.color,
                  background: `${step.color}08`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>{step.icon}</span>
                    <div>
                      <div className="text-sm font-semibold">{step.label}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display font-bold text-lg text-brand">
                      {step.value.toLocaleString()}
                    </div>
                    <div
                      className="text-xs font-bold"
                      style={{ color: step.color }}
                    >
                      {step.pct}%
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* AI insight */}
          <div className="mt-4 bg-accent/5 border border-accent/15 rounded-xl p-3">
            <p className="text-xs text-text">
              🤖{" "}
              <strong>AI Insight:</strong>{" "}
              {funnel.addToCart > 0 && funnel.purchase < funnel.addToCart * 0.2
                ? "High cart abandonment detected. Consider adding a coupon trigger at checkout to recover sales."
                : "Your funnel looks healthy. Keep promoting your top-viewed products."}
            </p>
          </div>
        </div>
      </div>

      {/* Revenue summary */}
      <div className="card p-4 md:p-6">
        <h2 className="font-bold text-base text-brand mb-4">💰 Revenue Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {[
            { label: "Today", total: revenue.today.total, count: revenue.today.count },
            { label: "This Week", total: revenue.week.total, count: revenue.week.count },
            { label: "This Month", total: revenue.month.total, count: revenue.month.count },
            { label: "All Time", total: revenue.allTime.total, count: revenue.allTime.count },
          ].map((r) => (
            <div key={r.label} className="bg-surface rounded-xl p-4">
              <div className="text-xs text-muted font-semibold uppercase tracking-wide mb-1">{r.label}</div>
              <div className="font-display font-bold text-xl text-brand">{formatPrice(r.total)}</div>
              <div className="text-xs text-muted mt-0.5">{r.count} orders</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
