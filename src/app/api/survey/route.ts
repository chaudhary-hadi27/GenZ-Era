import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { surveyResponses, users, contactMessages, orders } from "@/lib/db/schema";
import { addCoins } from "@/lib/db/queries";
import { desc, eq, sql } from "drizzle-orm";

// GET /api/survey — admin: list all survey responses
export async function GET() {
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom role field
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const responses = await db
    .select({
      id: surveyResponses.id,
      selections: surveyResponses.selections,
      createdAt: surveyResponses.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(surveyResponses)
    .leftJoin(users, eq(surveyResponses.userId, users.id))
    .orderBy(desc(surveyResponses.createdAt))
    .limit(100);

  // Aggregate: count each selection across all responses
  const selectionCounts: Record<string, number> = {};
  for (const r of responses) {
    const selections = r.selections as string[];
    for (const s of selections) {
      selectionCounts[s] = (selectionCounts[s] || 0) + 1;
    }
  }

  // Fetch Contact Messages
  const messages = await db
    .select()
    .from(contactMessages)
    .orderBy(desc(contactMessages.createdAt))
    .limit(50);

  // Match order counts by email
  const allUsers = await db.select({ id: users.id, email: users.email }).from(users);
  const usersMap = new Map(allUsers.map((u) => [u.id, u.email]));
  
  const orderCountsById = await db
    .select({ userId: orders.userId, count: sql<number>`count(*)::int` })
    .from(orders)
    .where(sql`${orders.userId} IS NOT NULL`)
    .groupBy(orders.userId);

  const orderCountsByEmail: Record<string, number> = {};
  for (const oc of orderCountsById) {
    if (oc.userId) {
      const email = usersMap.get(oc.userId);
      if (email) {
        orderCountsByEmail[email] = (orderCountsByEmail[email] || 0) + oc.count;
      }
    }
  }

  const enrichedMessages = messages.map(msg => ({
    ...msg,
    userOrderCount: orderCountsByEmail[msg.email] || 0
  }));

  return NextResponse.json({ 
    responses, 
    selectionCounts, 
    total: responses.length,
    contactMessages: enrichedMessages
  });
}

// POST /api/survey — submit a survey response (public)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { selections } = body;

    if (!Array.isArray(selections) || selections.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one option" },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    // @ts-expect-error – custom id field
    const userId = session?.user?.id as string | undefined;

    // Save the survey response
    await db.insert(surveyResponses).values({
      userId: userId ?? null,
      selections,
    });

    // Award 10 coins if the user is logged in
    let coinsAwarded = false;
    if (userId) {
      await addCoins(userId, 10, "survey_feedback");
      coinsAwarded = true;
    }

    return NextResponse.json({ success: true, coinsAwarded });
  } catch (error) {
    console.error("[Survey API]", error);
    return NextResponse.json(
      { error: "Failed to submit survey" },
      { status: 500 }
    );
  }
}
