import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getOrdersByUser, getOrderWithItems, getUserWishlist } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { users, coinTransactions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatPrice, getCoverImage } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { OrderDetailClient } from "@/components/public/OrderDetailClient";
import { UserNotifications } from "@/components/public/UserNotifications";

export default async function AccountPage() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session?.user?.id) redirect("/auth/login?callbackUrl=/account");

  // @ts-expect-error
  const userId = session.user.id as string;

  const [dbUserRes, ordersRaw, wishlistItems, coinHistory] = await Promise.all([
    db.select({ coins: users.coins, isPro: users.isPro, createdAt: users.createdAt }).from(users).where(eq(users.id, userId)).limit(1),
    getOrdersByUser(userId),
    getUserWishlist(userId),
    db.select().from(coinTransactions).where(eq(coinTransactions.userId, userId))
      .orderBy(desc(coinTransactions.createdAt)).limit(10),
  ]);

  const dbUser = dbUserRes[0] || { coins: 0, isPro: false, createdAt: new Date() };
  const coins = dbUser.coins;
  const isPro = dbUser.isPro;

  // Populate orders with items for the OrderDetailClient
  const orders = await Promise.all(
    ordersRaw.map(async (o) => {
      const populated = await getOrderWithItems(o.id);
      return (populated || { ...o, items: [] }) as any;
    })
  );

  return (
    <div className="container-pad py-10 max-w-5xl">
      {/* Profile header */}
      <div className="card mb-6 flex flex-wrap items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-accent/10 text-accent flex items-center justify-center font-display font-bold text-2xl">
          {session.user?.name?.charAt(0) ?? "U"}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display font-bold text-xl text-main">{session.user?.name}</h1>
            {isPro && (
              <span className="badge-pro flex items-center gap-1">⭐ Pro Member</span>
            )}
          </div>
          <p className="text-muted text-sm mt-0.5">{session.user?.email}</p>
          <div className="text-xs text-muted mt-2 inline-block bg-glass px-2 py-1 rounded-md">
            Member since <span suppressHydrationWarning>{new Date(dbUser.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Coins balance */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 text-center min-w-[140px]">
          <div className="font-display font-bold text-2xl text-amber-600">🪙 {coins}</div>
          <div className="text-xs text-amber-600 font-medium mt-0.5">Coins = Rs. {coins}</div>
        </div>

        {/* Pro upgrade CTA */}
        {!isPro && (
          <Link href="/account/pro" id="pro" className="scroll-mt-24 bg-gradient-to-r from-brand to-brand2 rounded-2xl px-5 py-3 text-center cursor-pointer hover:opacity-90 transition-opacity">
            <div className="text-white font-bold text-sm">Upgrade to Pro ⭐</div>
            <div className="text-white/60 text-xs mt-0.5">Exclusive deals & full perks</div>
          </Link>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Orders Summary */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-bold text-xl text-main">My Orders ({orders.length})</h2>
            {orders.length > 0 && (
              <Link href="/orders" className="text-sm text-accent font-semibold hover:underline bg-accent/5 px-3 py-1 rounded-lg">
                View All Orders →
              </Link>
            )}
          </div>

          {orders.length === 0 ? (
            <div className="card text-center py-12">
              <div className="text-4xl mb-3">📦</div>
              <h3 className="font-bold text-lg text-main mb-1">No orders yet</h3>
              <p className="text-muted text-sm mb-4">You haven&apos;t placed any orders. Start browsing our collection!</p>
              <Link href="/products" className="btn-primary inline-block">Start Shopping</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Show only the latest 2 orders as a summary */}
              {orders.slice(0, 2).map((o) => (
                <div key={o.id} className="card p-5 group hover:border-accent/30 transition-all border-l-4 border-l-accent">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="font-bold text-brand">#{o.id.slice(-8).toUpperCase()}</div>
                      <div className="text-[10px] text-muted font-medium uppercase tracking-wider">{new Date(o.createdAt).toLocaleDateString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-brand">{formatPrice(o.totalInPaisa)}</div>
                      <div className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full inline-block mt-1 ${o.status === "delivered" ? "bg-green-100 text-green-700" :
                          o.status === "cancelled" ? "bg-red-100 text-red-700" :
                            "bg-accent/10 text-accent"
                        }`}>
                        {o.status}
                      </div>
                    </div>
                  </div>
                  <div className="flex -space-x-2 overflow-hidden mb-4">
                    {o.items.slice(0, 4).map((item: any, i: number) => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-surface bg-glass overflow-hidden relative shadow-sm">
                        <Image src={item.productSnapshot?.imageUrl || "/placeholder.png"} alt="Product" fill className="object-cover" />
                      </div>
                    ))}
                    {o.items.length > 4 && (
                      <div className="w-8 h-8 rounded-full border-2 border-surface bg-glass flex items-center justify-center text-[10px] font-bold text-muted z-10 shadow-sm">
                        +{o.items.length - 4}
                      </div>
                    )}
                  </div>
                  <Link href="/orders" className="text-xs font-bold text-accent group-hover:underline">View Details →</Link>
                </div>
              ))}
              {orders.length > 2 && (
                <Link href="/orders" className="block text-center p-3 text-sm font-bold text-muted hover:text-main transition-colors bg-glass border border-dashed rounded-xl border-border">
                  +{orders.length - 2} more orders. View all history.
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Sidebar: Wishlist + Coins */}
        <div className="space-y-6">
          {/* Wishlist Sidebar Widget */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base text-main">❤️ Wishlist ({wishlistItems.length})</h2>
              {wishlistItems.length > 0 && (
                <Link href="/wishlist" className="text-xs text-accent font-semibold hover:underline">
                  View All
                </Link>
              )}
            </div>
            {wishlistItems.length === 0 ? (
              <div className="text-center py-6 bg-glass rounded-xl border border-border dashed">
                <span className="text-2xl opacity-50 block mb-2">🤍</span>
                <p className="text-muted text-xs">Save products you love here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {wishlistItems.slice(0, 4).map(({ product: p }) => {
                  const img = getCoverImage(p.images as Array<{ url: string; isCover: boolean }>);
                  return (
                    <Link key={p.id} href={`/products/${p.slug}`} className="flex items-center gap-3 hover:bg-glass p-1.5 rounded-2xl transition-all group">
                      <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-glass shrink-0 border border-border/10">
                        <Image src={img} alt={p.name} fill className="object-cover" sizes="44px" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold truncate text-main group-hover:text-accent transition-colors">{p.name}</div>
                        <div className="text-[11px] text-accent font-black mt-0.5">{formatPrice(p.priceInPaisa)}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coin history Sidebar Widget */}
          <div className="card">
            <h2 className="font-bold text-base text-brand mb-4">🪙 Coin History</h2>
            {coinHistory.length === 0 ? (
              <div className="text-center py-6 bg-surface rounded-xl border border-border dashed">
                <p className="text-muted text-xs">You&apos;ll earn coins with every order.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {coinHistory.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-2 rounded-xl border border-surface bg-white/50 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {tx.amount > 0 ? "🎉" : "🛒"}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs capitalize">
                          {tx.reason.replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px] text-muted" suppressHydrationWarning>
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <span className={`font-bold px-2 py-1 rounded-md ${tx.amount > 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount}
                    </span>
                  </div>
                ))}
                <UserNotifications />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
