import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getOrdersByUser, getUserWishlist } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { users, coinTransactions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatPrice, formatDate, getCoverImage } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";

export default async function AccountPage() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session?.user?.id) redirect("/auth/login?callbackUrl=/account");

  // @ts-expect-error
  const userId = session.user.id as string;

  const [orders, wishlistItems, coinHistory] = await Promise.all([
    getOrdersByUser(userId),
    getUserWishlist(userId),
    db.select().from(coinTransactions).where(eq(coinTransactions.userId, userId))
      .orderBy(desc(coinTransactions.createdAt)).limit(10),
  ]);

  // @ts-expect-error
  const isPro = session.user.isPro as boolean;
  // @ts-expect-error
  const coins = session.user.coins as number;

  const statusColors: Record<string, string> = {
    pending: "pill-pending",
    confirmed: "pill-confirmed",
    processing: "pill-processing",
    shipped: "pill-shipped",
    delivered: "pill-delivered",
    cancelled: "pill-cancelled",
  };

  return (
    <div className="container-pad py-10 max-w-5xl">
      {/* Profile header */}
      <div className="card mb-6 flex flex-wrap items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-accent/10 text-accent flex items-center justify-center font-display font-bold text-2xl">
          {session.user?.name?.charAt(0) ?? "U"}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display font-bold text-xl text-brand">{session.user?.name}</h1>
            {isPro && (
              <span className="badge-pro flex items-center gap-1">⭐ Pro Member</span>
            )}
          </div>
          <p className="text-muted text-sm mt-0.5">{session.user?.email}</p>
        </div>

        {/* Coins balance */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 text-center">
          <div className="font-display font-bold text-2xl text-amber-600">🪙 {coins}</div>
          <div className="text-xs text-amber-600 font-medium mt-0.5">Coins = Rs. {coins}</div>
        </div>

        {/* Pro upgrade CTA */}
        {!isPro && (
          <div className="bg-gradient-to-r from-brand to-brand2 rounded-2xl px-5 py-3 text-center">
            <div className="text-white font-bold text-sm">Upgrade to Pro ⭐</div>
            <div className="text-white/60 text-xs mt-0.5">Exclusive deals & early access</div>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Orders */}
        <div className="lg:col-span-2 card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-bold text-base text-brand">My Orders ({orders.length})</h2>
          </div>
          {orders.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-3xl mb-2">📦</div>
              <p className="text-muted text-sm">No orders yet</p>
              <Link href="/products" className="text-accent text-sm font-semibold mt-2 inline-block hover:underline">Start Shopping →</Link>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <span className="font-mono text-xs font-bold bg-surface px-2 py-0.5 rounded-lg">
                        {o.orderNumber}
                      </span>
                    </td>
                    <td className="font-bold text-sm">{formatPrice(o.totalInPaisa)}</td>
                    <td><span className={statusColors[o.status] ?? "pill-pending"}>{o.status}</span></td>
                    <td className="text-xs text-muted">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Sidebar: Wishlist + Coins */}
        <div className="space-y-5">
          {/* Wishlist */}
          <div className="card">
            <h2 className="font-bold text-base text-brand mb-3">❤️ Wishlist ({wishlistItems.length})</h2>
            {wishlistItems.length === 0 ? (
              <p className="text-muted text-sm">Save products you love here.</p>
            ) : (
              <div className="space-y-2">
                {wishlistItems.slice(0, 4).map(({ product: p }) => {
                  const img = getCoverImage(p.images as Array<{ url: string; isCover: boolean }>);
                  return (
                    <Link key={p.id} href={`/products/${p.slug}`} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-surface shrink-0">
                        <Image src={img} alt={p.name} fill className="object-cover" sizes="40px" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate">{p.name}</div>
                        <div className="text-xs text-accent font-bold">{formatPrice(p.priceInPaisa)}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coin history */}
          <div className="card">
            <h2 className="font-bold text-base text-brand mb-3">🪙 Coin History</h2>
            {coinHistory.length === 0 ? (
              <p className="text-muted text-sm">You&apos;ll earn coins with every order.</p>
            ) : (
              <div className="space-y-2">
                {coinHistory.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted capitalize">{tx.reason.replace(/_/g, " ")}</span>
                    <span className={`font-bold ${tx.amount > 0 ? "text-success" : "text-accent"}`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount} 🪙
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
