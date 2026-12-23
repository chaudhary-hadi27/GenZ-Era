// PATH: src/app/api/cron/revoke-memberships/route.ts
// Runs daily via Vercel Cron — auto-revokes expired memberships
// and sends expiry warning notifications 7 days, 3 days, 1 day before

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, notifications } from "@/lib/db/schema";
import { lte, eq, isNotNull, and, gte, between } from "drizzle-orm";

export async function GET(req: NextRequest) {
    // Verify cron secret so only authorized callers can run this; fail closed if unset
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
        return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
    }
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();

    // ── 1. Auto-revoke expired memberships ──
    const expired = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(and(eq(users.isPro, true), isNotNull(users.proExpiresAt), lte(users.proExpiresAt, now)));

    if (expired.length > 0) {
        await db
            .update(users)
            .set({ isPro: false })
            .where(and(eq(users.isPro, true), isNotNull(users.proExpiresAt), lte(users.proExpiresAt, now)));

        // Notify each expired user
        for (const user of expired) {
            await db.insert(notifications).values({
                userId: user.id,
                type: "membership_expired",
                title: "Your Pro Membership Has Expired",
                body: "Your Pro membership has ended. Renew anytime on the membership page to continue enjoying free delivery, early access, and 2x coin rewards.",
                isRead: false,
                createdAt: now,
            });
        }
    }

    // ── 2. Send warnings for memberships expiring in 7 days ──
    const in7days = new Date(now); in7days.setDate(in7days.getDate() + 7);
    const in7daysEnd = new Date(in7days); in7daysEnd.setHours(23, 59, 59);

    const expiring7 = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.isPro, true), isNotNull(users.proExpiresAt), between(users.proExpiresAt, in7days, in7daysEnd)));

    for (const user of expiring7) {
        await db.insert(notifications).values({
            userId: user.id,
            type: "membership_expiring",
            title: "⏳ Pro Membership Expiring in 7 Days",
            body: "Your Pro membership expires in 7 days. Renew now on the membership page to keep your benefits without interruption.",
            isRead: false,
            createdAt: now,
        });
    }

    // ── 3. Send warnings for memberships expiring in 3 days ──
    const in3days = new Date(now); in3days.setDate(in3days.getDate() + 3);
    const in3daysEnd = new Date(in3days); in3daysEnd.setHours(23, 59, 59);

    const expiring3 = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.isPro, true), isNotNull(users.proExpiresAt), between(users.proExpiresAt, in3days, in3daysEnd)));

    for (const user of expiring3) {
        await db.insert(notifications).values({
            userId: user.id,
            type: "membership_expiring",
            title: "⏳ Pro Membership Expiring in 3 Days",
            body: "Your Pro membership expires in 3 days. Don't lose your benefits — renew on the membership page now.",
            isRead: false,
            createdAt: now,
        });
    }

    // ── 4. Send warnings for memberships expiring tomorrow ──
    const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowEnd = new Date(tomorrow); tomorrowEnd.setHours(23, 59, 59);

    const expiring1 = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.isPro, true), isNotNull(users.proExpiresAt), between(users.proExpiresAt, tomorrow, tomorrowEnd)));

    for (const user of expiring1) {
        await db.insert(notifications).values({
            userId: user.id,
            type: "membership_expiring",
            title: "🚨 Pro Membership Expires Tomorrow",
            body: "Last chance — your Pro membership expires tomorrow. Renew now on the membership page to avoid losing your benefits.",
            isRead: false,
            createdAt: now,
        });
    }

    return NextResponse.json({
        success: true,
        revoked: expired.length,
        warned: { days7: expiring7.length, days3: expiring3.length, days1: expiring1.length },
    });
}

