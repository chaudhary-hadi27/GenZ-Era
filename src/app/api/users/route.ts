import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getUserByEmail } from "@/lib/db/queries";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimitResponse, registerRateLimiter } from "@/lib/rate-limit";

const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

// POST /api/users — register
export async function POST(req: NextRequest) {
  const limit = registerRateLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }
  try {
    const body = await req.json();
    const parsed = RegisterSchema.parse(body);

    const existing = await getUserByEmail(parsed.email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const [user] = await db
      .insert(users)
      .values({ name: parsed.name, email: parsed.email, passwordHash })
      .returning({ id: users.id, email: users.email, name: users.name });

    return NextResponse.json({ user }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

// GET /api/users — admin: list users
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const limit = Math.min(Math.max(1, Number(searchParams.get("limit") ?? 50) || 50), 100);
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);

  const rows = await db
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
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ users: rows });
}

// PATCH /api/users — admin: toggle pro, reset password, deactivate
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId, action, value, durationMonths, extraDays, expiresAt } = await req.json();
  if (!userId || !action) {
    return NextResponse.json({ error: "userId and action required" }, { status: 400 });
  }

  if (action === "togglePro" || action === "extendPro") {
    const grant = action === "extendPro" ? true : Boolean(value);
    if (grant) {
      const now = new Date();
      let baseDate = now;

      if (action === "extendPro") {
        const [existingUser] = await db
          .select({ proExpiresAt: users.proExpiresAt, proGrantedAt: users.proGrantedAt })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        if (existingUser?.proExpiresAt && existingUser.proExpiresAt > now) {
          baseDate = new Date(existingUser.proExpiresAt);
        }
      }

      let endDate: Date;
      if (expiresAt) {
        const parsed = new Date(expiresAt);
        endDate = Number.isNaN(parsed.getTime())
          ? new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, baseDate.getDate())
          : parsed;
      } else if (Number(extraDays) > 0) {
        endDate = new Date(baseDate.getTime() + Number(extraDays) * 86400000);
      } else {
        const months = Math.max(1, Number(durationMonths) || 1);
        endDate = new Date(baseDate);
        endDate.setMonth(endDate.getMonth() + months);
      }

      const updateFields: Partial<typeof users.$inferInsert> = {
        isPro: true,
        proExpiresAt: endDate,
      };
      if (action === "togglePro") {
        updateFields.proGrantedAt = now;
      }

      const [updated] = await db
        .update(users)
        .set(updateFields)
        .where(eq(users.id, userId))
        .returning({
          isPro: users.isPro,
          proGrantedAt: users.proGrantedAt,
          proExpiresAt: users.proExpiresAt,
        });

      return NextResponse.json({ ok: true, user: updated });
    }

    const [updated] = await db
      .update(users)
      .set({ isPro: false, proExpiresAt: null })
      .where(eq(users.id, userId))
      .returning({
        isPro: users.isPro,
        proGrantedAt: users.proGrantedAt,
        proExpiresAt: users.proExpiresAt,
      });

    return NextResponse.json({ ok: true, user: updated });
  } else if (action === "resetPassword") {
    const hash = await bcrypt.hash(value, 12);
    await db.update(users).set({ passwordHash: hash }).where(eq(users.id, userId));
  } else if (action === "toggleActive") {
    await db.update(users).set({ isActive: Boolean(value) }).where(eq(users.id, userId));
  }

  return NextResponse.json({ ok: true });
}
