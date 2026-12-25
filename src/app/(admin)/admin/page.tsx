import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  DollarSign,
  Mail,
  Receipt,
  ShoppingBag,
  Star,
  TrendingUp,
} from "lucide-react";
import {
  getAdminNeedsActionStats,
  getAdminOrdersPage,
  getRevenueStats,
  getSalesReportData,
} from "@/lib/db/queries";
import { formatDate, formatPrice } from "@/lib/utils";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { OrderPaymentToggle } from "@/components/admin/OrderPaymentToggle";
import { AdminOrderStatusUpdate } from "@/components/admin/AdminOrderStatusUpdate";
import { ManualOrderClient } from "@/components/admin/ManualOrderClient";
import { AdminOverviewFilters } from "@/components/admin/AdminOverviewFilters";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { SalesTrendChart } from "@/components/admin/charts/SalesTrendChart";

export const revalidate = 0;

const RANGE_DAYS: Record<string, { days: number; label: string }> = {
  today: { days: 1, label: "Today" },
  "7d": { days: 7, label: "Last 7 Days" },
  "30d": { days: 30, label: "Last 30 Days" },
  "90d": { days: 90, label: "Last 90 Days" },
};

function calcDelta(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; orderStatus?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const from = params?.from;
  const to = params?.to;
  const isCustom = params?.range === "custom" && Boolean(from && to);
  const rangeKey = isCustom
    ? "custom"
    : params?.range && RANGE_DAYS[params.range]
    ? params.range
    : "7d";
  const orderStatus = params?.orderStatus || "all";
  const rangeMeta = isCustom
    ? { days: 7, label: `${from} → ${to}` }
    : RANGE_DAYS[rangeKey];

  const [revenue, needsAction, recentOrdersPage, salesReport] = await Promise.all([
    getRevenueStats(),
    getAdminNeedsActionStats(),
    getAdminOrdersPage({ status: orderStatus, limit: 8, offset: 0 }),
    isCustom
      ? getSalesReportData({ from, to })
      : getSalesReportData(rangeMeta.days),
  ]);

  const periodOrders =
    rangeKey === "today" ? revenue.today.count : salesReport.currentPeriod.ordersCount;
  const periodRevenue =
    rangeKey === "today" ? revenue.today.total : salesReport.currentPeriod.revenuePaisa;
  const ordersDelta =
    rangeKey !== "today"
      ? calcDelta(salesReport.currentPeriod.ordersCount, salesReport.previousPeriod.ordersCount)
      : null;
  const revenueDelta =
    rangeKey !== "today"
      ? calcDelta(salesReport.currentPeriod.revenuePaisa, salesReport.previousPeriod.revenuePaisa)
      : null;

  const actionItems = [
    {
      label: "Pending Orders",
      count: needsAction.pendingOrders,
      href: "/admin/records?status=pending",
      icon: Clock,
    },
    {
      label: "Payments to Verify",
      count: needsAction.receiptsToVerify,
      href: "/admin/records?status=unverified",
      icon: Receipt,
    },
    {
      label: "Low Stock Products",
      count: needsAction.lowStockProducts,
      href: "/admin/products?filter=low_stock",
      icon: AlertTriangle,
    },
    {
      label: "Pro Requests",
      count: needsAction.pendingProRequests,
      href: "/admin/users?tab=pending",
      icon: Crown,
    },
    {
      label: "Pending Reviews",
      count: needsAction.pendingReviews,
      href: "/admin/customer-voice?tab=reviews&filter=pending",
      icon: Star,
    },
    {
      label: "Unread Messages",
      count: needsAction.unreadMessages,
      href: "/admin/customer-voice?tab=messages",
      icon: Mail,
    },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Store Overview"
        description="What needs your attention today"
        actions={
          <>
            <Link href="/admin/analytics" className="btn-secondary text-xs px-3.5 py-2">
              View Reports
            </Link>
            <ManualOrderClient />
          </>
        }
      />

      <AdminOverviewFilters
        currentRange={rangeKey}
        currentOrderStatus={orderStatus}
        from={from}
        to={to}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          label={`Orders (${rangeMeta.label})`}
          value={periodOrders}
          icon={ShoppingBag}
          delta={ordersDelta}
          href="/admin/records?status=all"
        />
        <MetricCard
          label={`Sales (${rangeMeta.label})`}
          value={formatPrice(periodRevenue)}
          icon={DollarSign}
          delta={revenueDelta}
          tone="success"
        />
        <MetricCard
          label="Month Revenue"
          value={formatPrice(revenue.month.total)}
          subtitle={`${revenue.month.count} orders`}
          icon={TrendingUp}
          href="/admin/analytics"
        />
        <MetricCard
          label="Needs Action"
          value={needsAction.total}
          icon={AlertTriangle}
          tone={needsAction.total > 0 ? "warning" : "success"}
        />
      </div>

      {/* Needs Action Queue */}
      <div className="card">
        <div className="flex items-center justify-between mb-4 gap-2">
          <h2 className="font-bold text-base text-brand">Needs Action</h2>
          {needsAction.total === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success/10 px-2.5 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              All caught up!
            </span>
          ) : (
            <span className="text-xs text-muted">Click any item to resolve it</span>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {actionItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2 ${
                  item.count > 0
                    ? "border-accent/40 bg-accent/5 hover:border-accent"
                    : "border-border bg-glass hover:border-border/80 opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className={`w-4 h-4 ${item.count > 0 ? "text-accent" : "text-muted"}`}
                    strokeWidth={1.75}
                  />
                  <span
                    className={`font-display font-bold text-xl ${
                      item.count > 0 ? "text-accent" : "text-muted"
                    }`}
                  >
                    {item.count}
                  </span>
                </div>
                <div className="text-xs font-semibold text-text leading-snug">{item.label}</div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Sales & Orders Chart */}
      <SalesTrendChart
        data={salesReport.dailySeries}
        title={`${rangeMeta.label} Sales & Orders`}
      />

      {/* Recent Orders */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-bold text-base text-brand">
            Recent Orders {orderStatus !== "all" ? `(${orderStatus})` : ""}
          </h2>
          <Link
            href={`/admin/records?status=${orderStatus}`}
            className="text-xs font-bold text-accent hover:underline"
          >
            View all ({recentOrdersPage.totalCount}) →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentOrdersPage.orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-muted text-sm">
                    No orders match this filter.
                  </td>
                </tr>
              ) : (
                recentOrdersPage.orders.map(({ order }) => (
                  <tr key={order.id}>
                    <td className="font-mono text-xs font-bold text-brand">
                      <Link
                        href={`/admin/records/${order.id}`}
                        className="hover:text-accent hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="text-sm font-medium text-text">
                      {order.shippingAddress?.name || "N/A"}
                    </td>
                    <td className="text-sm font-bold text-text">
                      {formatPrice(order.totalInPaisa)}
                    </td>
                    <td className="text-xs capitalize text-muted">
                      <div className="flex items-center gap-1.5">
                        <span>{order.paymentMethod.replace("_", " ")}</span>
                        <OrderPaymentToggle orderId={order.id} initialPaid={order.isPaid} />
                      </div>
                    </td>
                    <td>
                      <AdminOrderStatusUpdate
                        orderId={order.id}
                        currentStatus={order.status}
                        currentTracking={order.trackingNumber}
                      />
                    </td>
                    <td className="text-xs text-muted">{formatDate(order.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
