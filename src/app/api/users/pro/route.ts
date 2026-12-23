import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, coinTransactions, membershipRequests } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id as string;

    const result = await db.transaction(async (tx) => {
      const [user] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) {
        return { status: 404 as const, error: "User not found" };
      }

      // Require an admin-approved membership payment before granting Pro or bonus coins
      const [approvedPayment] = await tx
        .select({ id: membershipRequests.id })
        .from(membershipRequests)
        .where(
          and(
            eq(membershipRequests.userId, userId),
            eq(membershipRequests.status, "approved")
          )
        )
        .limit(1);

      if (!approvedPayment) {
        return {
          status: 403 as const,
          error: "An admin-approved membership payment is required.",
        };
      }

      const [existingBonus] = await tx
        .select({ id: coinTransactions.id })
        .from(coinTransactions)
        .where(
          and(
            eq(coinTransactions.userId, userId),
            eq(coinTransactions.reason, "pro_activation_bonus")
          )
        )
        .limit(1);

      if (user.isPro && existingBonus) {
        return { status: 400 as const, error: "Already a Pro member" };
      }

      const bonusCoins = existingBonus ? 0 : 500;
      await tx
        .update(users)
        .set({
          isPro: true,
          ...(bonusCoins > 0 ? { coins: sql`${users.coins} + ${bonusCoins}` } : {}),
        })
        .where(eq(users.id, userId));

      if (bonusCoins > 0) {
        await tx.insert(coinTransactions).values({
          userId,
          amount: bonusCoins,
          reason: "pro_activation_bonus",
        });
      }

      return { status: 200 as const };
    });

    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, message: "Welcome to Pro!" });
  } catch (error) {
    console.error("Pro activation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
