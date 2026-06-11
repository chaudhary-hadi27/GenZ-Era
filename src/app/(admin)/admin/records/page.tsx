import { getRevenueStats, getAdminOrders } from "@/lib/db/queries";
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
  const status = params?.status;
  const search = params?.search;

  const [revenue, ordersResult, topProducts] = await Promise.all([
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
  ]);

  let aiAdvice = [
    (topProducts[0]?.totalSales ?? 0) < 5
      ? `📦 "${topProducts[0]?.name ?? "Top Product"}" has low sales. Try adding a flash deal or lowering the price slightly.`
      : `🔥 "${topProducts[0]?.name ?? "Top Product"}" is your best seller — make sure stock is always replenished.`,
    revenue.week.count < 10
      ? "📣 Sales are slow this week. Consider activating a coupon code or running a social media promotion."
      : "📈 Great week! Your conversion rate is healthy. Keep promoting your top-viewed products.",
    "💡 Products with a 'compare-at price' shown sell 23% more than those without price anchoring.",
  ];

  try {
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      const statsContext = `
      Revenue Today: PKR ${revenue.today.total / 100} (${revenue.today.count} orders)
      Revenue This Week: PKR ${revenue.week.total / 100} (${revenue.week.count} orders)
      Revenue This Month: PKR ${revenue.month.total / 100} (${revenue.month.count} orders)
      Top 5 Products by Sales:
      ${topProducts.map(p => `- ${p.name}: ${p.totalSales} sold (Price: PKR ${p.priceInPaisa / 100})`).join('\n')}
      `;

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are an expert e-commerce business advisor. Analyze the provided sales data and return exactly 3 actionable, specific business advice sentences for the store owner. Return ONLY 3 separate lines. Do not use markdown lists. Start each line with an appropriate emoji. Use Pakistani context and keep sentences short.",
            },
            { role: "user", content: statsContext },
          ],
          max_tokens: 300,
          temperature: 0.7,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const lines = content.split('\n').map((l: string) => l.trim().replace(/^[-*]\s*/, '')).filter(Boolean);
          if (lines.length >= 3) {
            aiAdvice = lines.slice(0, 3);
          }
        }
      }
    }
  } catch (err) {
    console.error("Groq AI Advice Error:", err);
  }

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

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top Products */}
        <div className="card">
          <h2 className="font-bold text-base text-brand mb-4">🏆 Top Products</h2>
          <div className="space-y-3">
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted">No sales data yet.</p>
            ) : (
              topProducts.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className={`font-display font-bold text-lg w-6 ${i < 3 ? "text-accent" : "text-muted"}`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{p.name}</div>
                    <div className="text-xs text-muted">{p.totalSales} units sold</div>
                  </div>
                  <div className="text-sm font-bold text-success">
                    {formatPrice(p.priceInPaisa * p.totalSales)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* AI Sales Advice */}
        <div className="lg:col-span-2 rounded-2xl overflow-hidden"
          style={{ background: "linear-gradient(135deg, #0f0f1a, #1a1a2e)" }}>
          <div className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🤖</span>
              <h2 className="font-display font-bold text-white text-base">AI Sales Advice — This Week</h2>
            </div>
            <div className="space-y-3">
              {aiAdvice.map((tip, i) => (
                <div key={i} className="flex gap-2.5 bg-white/5 rounded-xl p-3">
                  <span className="text-white/40 text-xs font-bold w-4 shrink-0 mt-0.5">{i + 1}</span>
                  <p className="text-white/70 text-sm leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Orders table */}
      <div className="card p-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-border">
          <h2 className="font-bold text-base text-brand">All Orders</h2>
          <RecordsControls />
        </div>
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
