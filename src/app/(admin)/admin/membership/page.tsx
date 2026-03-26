import { db } from "@/lib/db";
import { membershipRequests, users } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { AdminMembershipClient } from "@/components/admin/AdminMembershipClient";

export default async function AdminMembershipPage() {
  const requests = await db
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
    .orderBy(desc(membershipRequests.createdAt));

  return (
    <div className="p-8">
      <div className="mb-10">
        <h1 className="font-display font-black text-3xl text-brand tracking-tight">Member Requests</h1>
        <p className="text-brand/50 font-medium mt-1">Review receipts and approve Pro status for manual payments.</p>
      </div>

      <AdminMembershipClient initialRequests={requests as any} />
    </div>
  );
}
