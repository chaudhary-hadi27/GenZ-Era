import Link from "next/link";
import { Calendar, CalendarDays, CalendarRange, Paperclip, Trophy } from "lucide-react";
import { getRevenueStats, getAdminOrdersPage, getOrderStatusCounts } from "@/lib/db/queries";
import { formatPrice, formatDate } from "@/lib/utils";
import { ManualOrderClient } from "@/components/admin/ManualOrderClient";
import { RecordsControls, ExportPDFButton } from "@/components/admin/RecordsControls";
import { RecordsPagination } from "@/components/admin/RecordsPagination";
import { AdminOrderStatusUpdate } from "@/components/admin/AdminOrderStatusUpdate";
import { OrderDeleteButton } from "@/components/admin/OrderDeleteButton";
import { OrderDetailDrawerButton } from "@/components/admin/OrderDetailDrawerButton";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { FullscreenSection, RecordsFullscreenProvider } from "@/components/admin/ui/FullscreenSection";
import { OrderPaymentToggle } from "@/components/admin/OrderPaymentToggle";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export const revalidate = 0; // always fresh for records

export default async function AdminRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string; page?: string }>;
}) {
  const params = await searchParams;
  const status = params?.status ?? "pending";
  const search = params?.search;
  const page = Math.max(1, Number(params?.page ?? 1) || 1);
  const pageSize = 20;

  const [revenue, ordersPage, topProducts, statusCounts] = await Promise.all([
    getRevenueStats(),
    getAdminOrdersPage({ limit: pageSize, offset: (page - 1) * pageSize, status, search }),
    db.select({
      id: products.id,
      name: products.name,
      totalSales: products.totalSales,
      priceInPaisa: products.priceInPaisa,
    })
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(desc(products.totalSales))
      .limit(5),
    getOrderStatusCounts(),
  ]);

  return (
    <div className="p-3 sm:p-4 md:p-8 space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-brand">Sales Records & Revenue</h1>
          <p className="text-muted text-xs sm:text-sm mt-1">Every order, customer, and sale tracked here</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <ExportPDFButton />
          <ManualOrderClient />
        </div>
      </div>

      {/* Revenue cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Today"
          value={formatPrice(revenue.today.total)}
          subtitle={`${revenue.today.count} orders`}
          icon={Calendar}
        />
        <MetricCard
          label="This Week"
          value={formatPrice(revenue.week.total)}
          subtitle={`${revenue.week.count} orders`}
          icon={CalendarDays}
        />
        <MetricCard
          label="This Month"
          value={formatPrice(revenue.month.total)}
          subtitle={`${revenue.month.count} orders`}
          icon={CalendarRange}
        />
        <MetricCard
          label="All Time"
          value={formatPrice(revenue.allTime.total)}
          subtitle={`${revenue.allTime.count} orders`}
          icon={Trophy}
          tone="success"
        />
      </div>

      {/* Top Products */}
      <div className="card">
        <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-accent" /> Top Selling Products
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted col-span-full">No sales data yet.</p>
          ) : (
            topProducts.map((p, i) => (
              <div key={p.id} className="flex flex-col bg-surface p-4 rounded-2xl border border-border/60 relative overflow-hidden group">
                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-accent/10 text-accent flex items-center justify-center font-display font-black text-xs">
                  {i + 1}
                </div>
                <div className="text-sm font-bold truncate mt-2 pr-6">{p.name}</div>
                <div className="text-xs text-muted mt-1">{p.totalSales} units sold</div>
                <div className="text-sm font-black text-success mt-4">
                  {formatPrice(p.priceInPaisa * p.totalSales)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Orders table */}
      <RecordsFullscreenProvider>
        <FullscreenSection>
          <div className="card p-0 overflow-hidden">
        <RecordsControls counts={statusCounts} />
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Source</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {ordersPage.orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted">
                    No orders yet. They&apos;ll appear here as customers check out.
                  </td>
                </tr>
              ) : (
                ordersPage.orders.map(({ order }) => {
                  return (
                    <tr key={order.id}>
                      <td>
                        <Link
                          href={`/admin/records/${order.id}`}
                          className="font-mono text-xs font-bold text-brand hover:text-accent hover:underline bg-surface px-2 py-0.5 rounded-lg inline-block"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="text-sm font-medium text-text">
                        {order.shippingAddress?.name || "N/A"}
                      </td>
                      <td className="text-sm text-muted">
                        {(order as { items?: unknown[] }).items?.length || 0} items
                      </td>
                      <td className="text-sm font-bold text-text">{formatPrice(order.totalInPaisa)}</td>
                      <td className="text-sm capitalize text-muted">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{order.paymentMethod.replace("_", " ")}</span>
                          <OrderPaymentToggle orderId={order.id} initialPaid={order.isPaid} />
                        </div>
                        {order.paymentReceiptUrl && (
                          <a 
                            href={order.paymentReceiptUrl} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-[10px] text-accent hover:underline flex items-center gap-1 mt-1 font-bold"
                          >
                            <Paperclip className="w-3 h-3" /> View Receipt
                          </a>
                        )}
                      </td>
                      <td>
                        <span className="text-xs capitalize text-muted">{order.source}</span>
                      </td>
                      <td>
                        <AdminOrderStatusUpdate
                          orderId={order.id}
                          currentStatus={order.status}
                          currentTracking={order.trackingNumber}
                        />
                      </td>
                      <td className="text-xs text-muted">{formatDate(order.createdAt)}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <OrderDetailDrawerButton order={order} />
                          <OrderDeleteButton orderId={order.id} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <RecordsPagination
          page={page}
          pageSize={pageSize}
          totalCount={ordersPage.totalCount}
        />
          </div>
        </FullscreenSection>
      </RecordsFullscreenProvider>
    </div>
  );
}
