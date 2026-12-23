import { db } from "@/lib/db";
import { getBrandSettings } from "@/lib/db/queries";
import { resolveMembershipPricing } from "@/lib/membership";
import { users, membershipRequests } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { PeopleClient } from "@/components/admin/PeopleClient";

export const revalidate = 0;

export default async function AdminPeoplePage() {
  const [allUsers, requests, settings] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isPro: users.isPro,
        proExpiresAt: users.proExpiresAt,
        proGrantedAt: users.proGrantedAt,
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
        durationMonths: membershipRequests.durationMonths,
        status: membershipRequests.status,
        createdAt: membershipRequests.createdAt,
      })
      .from(membershipRequests)
      .innerJoin(users, eq(membershipRequests.userId, users.id))
      .orderBy(desc(membershipRequests.createdAt)),
    getBrandSettings(),
  ]);

  const initialPricing = resolveMembershipPricing(
    settings.membershipPricing,
    settings.membershipFee
  );

  return (
    <PeopleClient
      initialUsers={allUsers as Parameters<typeof PeopleClient>[0]["initialUsers"]}
      initialRequests={requests as Parameters<typeof PeopleClient>[0]["initialRequests"]}
      initialPricing={initialPricing}
    />
  );
}
