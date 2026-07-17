import { getRevenueStats, getAdminOrders, getOrderStatusCounts } from "@/lib/db/queries";
import { formatPrice, formatDate } from "@/lib/utils";
import { ManualOrderClient } from "@/components/admin/ManualOrderClient";
import { RecordsControls, ExportPDFButton } from "@/components/admin/RecordsControls";
import { AdminOrderStatusUpdate } from "@/components/admin/AdminOrderStatusUpdate";
import { OrderDeleteButton } from "@/components/admin/OrderDeleteButton";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export const revalidate = 0; // always fresh for records

export default async function AdminRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>;
}) {
  const params = await searchParams;
  const status = params?.status || "pending";
  const search = params?.search;

  const [revenue, ordersResult, topProducts, statusCounts] = await Promise.all([
    getRevenueStats(),
    getAdminOrders({ limit: 30, status, search }),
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
    <div className="p-4 md:p-8 space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand">Sales Records & Revenue</h1>
          <p className="text-muted text-sm mt-1">Every order, customer, and sale tracked here</p>
        </div>
        <div className="flex gap-2">
          <ExportPDFButton />
          <ManualOrderClient />
        </div>
      </div>

      {/* Revenue cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Today", total: revenue.today.total, count: revenue.today.count, icon: "📅" },
          { label: "This Week", total: revenue.week.total, count: revenue.week.count, icon: "📆" },
          { label: "This Month", total: revenue.month.total, count: revenue.month.count, icon: "🗓️" },
          { label: "All Time", total: revenue.allTime.total, count: revenue.allTime.count, icon: "🏆" },
        ].map((r) => (
          <div key={r.label} className="card relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 rounded-full bg-accent/5 -translate-y-4 translate-x-4" />
            <div className="text-2xl mb-2">{r.icon}</div>
            <div className="font-display font-extrabold text-2xl text-brand">{formatPrice(r.total)}</div>
            <div className="text-xs text-muted mt-0.5">{r.label}</div>
            <div className="text-xs text-muted mt-1 font-medium">{r.count} orders</div>
          </div>
        ))}
      </div>

      {/* Top Products */}
      <div className="card">
        <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2">
          <span>🏆</span> Top Selling Products
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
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
              {ordersResult.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted">
                    No orders yet. They&apos;ll appear here as customers check out.
                  </td>
                </tr>
              ) : (
                ordersResult.map(({ order, user }) => {
                  const addr = order.shippingAddress as { name: string; city: string };
                  return (
                    <tr key={order.id}>
                      <td>
                        <span className="font-mono text-xs font-bold text-muted bg-surface px-2 py-0.5 rounded-lg">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="text-sm font-medium text-text">
                        {order.shippingAddress?.name || "N/A"}
                      </td>
                      <td className="text-sm text-muted">
                        {(order as any).items?.length || 0} items
                      </td>
                      <td className="text-sm font-bold text-text">{formatPrice(order.totalInPaisa)}</td>
                      <td className="text-sm capitalize text-muted">
                        <div>{order.paymentMethod.replace("_", " ")}</div>
                        {order.paymentReceiptUrl && (
                          <a 
                            href={order.paymentReceiptUrl} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-[10px] text-accent hover:underline flex items-center gap-1 mt-1 font-bold"
                          >
                            📎 View Receipt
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
                        <OrderDeleteButton orderId={order.id} />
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
