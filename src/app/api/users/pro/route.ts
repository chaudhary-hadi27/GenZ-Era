import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, coinTransactions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    // @ts-expect-error
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // @ts-expect-error
    const userId = session.user.id as string;

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (user.isPro) {
      return NextResponse.json({ error: "Already a Pro member" }, { status: 400 });
    }

    // Activate Pro status and award 500 bonus coins!
    await db.transaction(async (tx) => {
      await tx.update(users).set({ 
        isPro: true,
        coins: (user.coins || 0) + 500
      }).where(eq(users.id, userId));

      await tx.insert(coinTransactions).values({
        userId,
        amount: 500,
        reason: "pro_activation_bonus"
      });
    });

    return NextResponse.json({ success: true, message: "Welcome to Pro!" });

  } catch (error) {
    console.error("Pro activation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
