import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getOrdersByUser, getOrderWithItems } from "@/lib/db/queries";
import { OrderDetailClient } from "@/components/public/OrderDetailClient";
import Link from "next/link";
import { ClearHistoryButton } from "@/components/public/ClearHistoryButton";

export default async function OrdersPage() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session?.user?.id) redirect("/auth/login?callbackUrl=/orders");

  // @ts-expect-error
  const userId = session.user.id as string;

  const ordersRaw = await getOrdersByUser(userId);

  // Populate orders with items for the OrderDetailClient
  const orders = await Promise.all(
    ordersRaw.map(async (o) => {
      const populated = await getOrderWithItems(o.id);
      return populated || o;
    })
  );

  const hasDeletable = orders.some(
    (o) => o.status === "delivered" || o.status === "cancelled"
  );

  return (
    <div className="container-pad py-10 max-w-5xl">
       <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display font-black text-3xl text-main uppercase tracking-tight">My Orders</h1>
            <p className="text-muted text-sm font-medium mt-1">Track and manage your order history.</p>
          </div>
          <div className="flex items-center gap-3">
            {hasDeletable && <ClearHistoryButton />}
            <Link href="/account" className="bg-glass border border-border px-5 py-2.5 rounded-2xl text-sm font-bold text-main hover:bg-surface transition-colors">
              ← Account
            </Link>
          </div>
       </div>

       {orders.length === 0 ? (
          <div className="card text-center py-20 border-dashed border-2">
            <div className="text-5xl mb-4 opacity-50">📦</div>
            <h3 className="font-bold text-xl text-main mb-2">No orders found</h3>
            <p className="text-muted text-sm mb-6 max-w-sm mx-auto">Looks like you haven't placed any orders yet. Time to change that?</p>
            <Link href="/products" className="btn-primary inline-block px-8">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-8">
            {orders.map((o) => (
              <OrderDetailClient key={o.id} order={o} />
            ))}
          </div>
        )}
    </div>
  );
}
