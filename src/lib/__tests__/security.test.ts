import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockSelectResult, mockDb } = vi.hoisted(() => {
  const mockSelectResult: unknown[] = [];
  const mockDb = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => mockSelectResult),
        })),
      })),
    })),
  };
  return { mockSelectResult, mockDb };
});

vi.mock("@/lib/db", () => ({
  db: mockDb,
}));

vi.mock("@/lib/db/index", () => ({
  db: mockDb,
}));

vi.mock("@auth/drizzle-adapter", () => ({
  DrizzleAdapter: vi.fn(() => ({})),
}));

import { authOptions } from "@/lib/auth";
import { sanitizeHtmlContent, safeJsonLd } from "@/lib/sanitize";
import { createRateLimiter, getClientIp } from "@/lib/rate-limit";
import { GET as cronGet } from "@/app/api/cron/revoke-memberships/route";
import { normalizePhone } from "@/lib/db/queries";

describe("authOptions security", () => {
  beforeEach(() => {
    mockSelectResult.length = 0;
  });

  it("does not enable allowDangerousEmailAccountLinking on GoogleProvider", () => {
    const googleProvider = authOptions.providers.find(
      (p) => p.id === "google"
    ) as unknown as { options?: { allowDangerousEmailAccountLinking?: boolean } };
    expect(googleProvider?.options?.allowDangerousEmailAccountLinking).not.toBe(true);
  });

  it("ignores client session payload on jwt update and reloads role/status from DB", async () => {
    mockSelectResult.push({
      role: "customer",
      isActive: true,
      coins: 250,
      isPro: true,
    });

    const jwtCallback = authOptions.callbacks?.jwt;
    expect(jwtCallback).toBeDefined();

    const token = await jwtCallback!({
      token: { id: "user-1", role: "customer", coins: 0, isPro: false },
      trigger: "update",
      session: { role: "admin", isPro: true, coins: 999999 },
    } as Parameters<NonNullable<typeof jwtCallback>>[0]);

    expect(token.role).toBe("customer");
    expect(token.coins).toBe(250);
    expect(token.isPro).toBe(true);
    expect(token.isActive).toBe(true);
  });

  it("downgrades inactive users when reloading from DB", async () => {
    mockSelectResult.push({
      role: "admin",
      isActive: false,
      coins: 500,
      isPro: true,
    });

    const jwtCallback = authOptions.callbacks?.jwt;
    const token = await jwtCallback!({
      token: { id: "user-2", role: "admin", coins: 500, isPro: true },
    } as Parameters<NonNullable<typeof jwtCallback>>[0]);

    expect(token.isActive).toBe(false);
    expect(token.role).toBe("customer");
    expect(token.coins).toBe(0);
    expect(token.isPro).toBe(false);
  });
});

describe("sanitizeHtmlContent & safeJsonLd", () => {
  it("strips dangerous HTML tags, event handlers, and javascript: URLs", () => {
    const dirty =
      '<p>Hello <strong>World</strong></p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">click</a><a href="https://example.com">safe</a>';
    const clean = sanitizeHtmlContent(dirty);

    expect(clean).toContain("<p>Hello <strong>World</strong></p>");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain('href="https://example.com"');
  });

  it("escapes <, >, and & in JSON-LD output", () => {
    const serialized = safeJsonLd({
      name: '</script><script>alert("xss")</script> & more',
    });

    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
  });
});

describe("rate limiter", () => {
  it("enforces max requests within window and resets after windowMs", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
    expect(limiter.check("1.2.3.4", 1000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 2000).allowed).toBe(true);

    const blocked = limiter.check("1.2.3.4", 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    const afterReset = limiter.check("1.2.3.4", 62_000);
    expect(afterReset.allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip", () => {
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" }))
    ).toBe("203.0.113.1");
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe(
      "198.51.100.2"
    );
    expect(getClientIp(new Headers())).toBe("anon");
  });
});

describe("cron revoke-memberships auth", () => {
  it("fails with 500 when CRON_SECRET is unset, even with Bearer undefined", async () => {
    const prev = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    try {
      const req = new NextRequest("http://localhost/api/cron/revoke-memberships", {
        headers: { authorization: "Bearer undefined" },
      });
      const res = await cronGet(req);
      expect(res.status).toBe(500);
    } finally {
      if (prev !== undefined) process.env.CRON_SECRET = prev;
    }
  });

  it("fails with 401 when CRON_SECRET is set and header does not match", async () => {
    const prev = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "super-secret-value";
    try {
      const req = new NextRequest("http://localhost/api/cron/revoke-memberships", {
        headers: { authorization: "Bearer wrong" },
      });
      const res = await cronGet(req);
      expect(res.status).toBe(401);
    } finally {
      if (prev !== undefined) process.env.CRON_SECRET = prev;
      else delete process.env.CRON_SECRET;
    }
  });
});

describe("normalizePhone", () => {
  it("normalizes Pakistani phone formats consistently", () => {
    expect(normalizePhone("0300-1234567")).toBe("03001234567");
    expect(normalizePhone("+92 300 1234567")).toBe("03001234567");
    expect(normalizePhone("00923001234567")).toBe("03001234567");
  });
});
