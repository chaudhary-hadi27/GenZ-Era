import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { UsersClient } from "@/components/admin/UsersClient";

export default async function AdminUsersPage() {
  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isPro: users.isPro,
      coins: users.coins,
      createdAt: users.createdAt,
      isActive: users.isActive,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(100);

  return (
    <div className="p-8">
      <div className="mb-10">
        <h1 className="font-display font-black text-3xl text-brand tracking-tight">Users Management</h1>
        <p className="text-brand/50 font-medium mt-1">Manage accounts, suspend users, and handle Pro subscriptions.</p>
      </div>

      <UsersClient initialUsers={allUsers as any[]} />
    </div>
  );
}
