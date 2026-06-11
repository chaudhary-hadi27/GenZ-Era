import { db } from "@/lib/db";
import { users, membershipRequests } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { PeopleClient } from "@/components/admin/PeopleClient";

export default async function AdminPeoplePage() {
  const [allUsers, requests] = await Promise.all([
    db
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
      .limit(100),
    db
      .select({
        id: membershipRequests.id,
        userId: membershipRequests.userId,
        userName: users.name,
        userEmail: users.email,
        receiptUrl: membershipRequests.receiptUrl,
        paymentMethod: membershipRequests.paymentMethod,
        amount: membershipRequests.amount,
        status: membershipRequests.status,
        createdAt: membershipRequests.createdAt,
      })
      .from(membershipRequests)
      .innerJoin(users, eq(membershipRequests.userId, users.id))
      .orderBy(desc(membershipRequests.createdAt)),
  ]);

  return <PeopleClient initialUsers={allUsers as any[]} initialRequests={requests as any[]} />;
}
