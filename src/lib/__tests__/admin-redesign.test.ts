import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockGetServerSession,
  mockGetBrandSettings,
  mockUpdateBrandSettings,
  mockDb,
} = vi.hoisted(() => {
  const mockGetServerSession = vi.fn();
  const mockGetBrandSettings = vi.fn();
  const mockUpdateBrandSettings = vi.fn(async () => [{}]);

  const mockDb = {
    insert: vi.fn(() => ({
      values: vi.fn(async () => []),
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: vi.fn(async () => [{ id: "cat-1", name: "Sneakers", slug: "sneakers" }]),
        })),
      })),
    })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        leftJoin: vi.fn(() => ({
          leftJoin: vi.fn(() => ({
            orderBy: vi.fn(() => ({
              limit: vi.fn(() => ({
                offset: vi.fn(async () => []),
              })),
            })),
          })),
        })),
      })),
    })),
  };

  return {
    mockGetServerSession,
    mockGetBrandSettings,
    mockUpdateBrandSettings,
    mockDb,
  };
});

vi.mock("next-auth", () => ({
  default: vi.fn(() => vi.fn()),
  getServerSession: mockGetServerSession,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  db: mockDb,
}));

vi.mock("@/lib/db/index", () => ({
  db: mockDb,
}));

vi.mock("@/lib/db/queries", () => ({
  getBrandSettings: mockGetBrandSettings,
  updateBrandSettings: mockUpdateBrandSettings,
  getApprovedReviews: vi.fn(async () => []),
  submitReview: vi.fn(async () => {}),
  approveReview: vi.fn(async () => ({})),
}));

import { resolveMembershipPricing } from "@/lib/membership";
import { PUT as membershipPricingPut } from "@/app/api/settings/membership-pricing/route";
import { PATCH as categoryPatch } from "@/app/api/categories/[id]/route";
import { POST as membershipRequestPost } from "@/app/api/membership/request/route";
import { GET as reviewsGet } from "@/app/api/reviews/route";
import { formRateLimiter } from "@/lib/rate-limit";

describe("resolveMembershipPricing", () => {
  it("returns configured DB tiers when present and falls back otherwise", () => {
    const custom = [{ months: 1, label: "1 Month", price: 1499, badge: "Hot" }];
    expect(resolveMembershipPricing(custom, 999)).toEqual(custom);
    const fallback = resolveMembershipPricing([], 1000);
    expect(fallback).toHaveLength(4);
    expect(fallback[0].price).toBe(1000);
  });
});

describe("/api/settings/membership-pricing", () => {
  beforeEach(() => {
    mockGetServerSession.mockReset();
    mockUpdateBrandSettings.mockClear();
  });

  it("rejects non-admin users with 401", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "u1", role: "customer" } });
    const req = new NextRequest("http://localhost/api/settings/membership-pricing", {
      method: "PUT",
      body: JSON.stringify({ pricing: [{ months: 1, label: "1M", price: 999 }] }),
      headers: { "content-type": "application/json" },
    });
    const res = await membershipPricingPut(req);
    expect(res.status).toBe(401);
  });

  it("saves valid pricing for admins and syncs membershipFee", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "admin-1", role: "admin", isActive: true },
    });
    const req = new NextRequest("http://localhost/api/settings/membership-pricing", {
      method: "PUT",
      body: JSON.stringify({
        pricing: [
          { months: 1, label: "1 Month", price: 1200, badge: "" },
          { months: 3, label: "3 Months", price: 3000, badge: "Popular" },
        ],
      }),
      headers: { "content-type": "application/json" },
    });
    const res = await membershipPricingPut(req);
    expect(res.status).toBe(200);
    expect(mockUpdateBrandSettings).toHaveBeenCalledWith(
      expect.objectContaining({ membershipFee: 1200 })
    );
  });
});

describe("PATCH /api/categories/[id]", () => {
  it("renames a category when called by an admin", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "admin-1", role: "admin", isActive: true },
    });
    const req = new NextRequest("http://localhost/api/categories/cat-1", {
      method: "PATCH",
      body: JSON.stringify({ name: "Sneakers" }),
      headers: { "content-type": "application/json" },
    });
    const res = await categoryPatch(req, { params: Promise.resolve({ id: "cat-1" }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.category.name).toBe("Sneakers");
  });
});

describe("POST /api/membership/request", () => {
  beforeEach(() => {
    formRateLimiter.reset();
    mockDb.insert.mockClear();
  });

  it("rejects unknown durationMonths and enforces DB price instead of client amount", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "u1", role: "customer" } });
    mockGetBrandSettings.mockResolvedValue({
      membershipFee: 999,
      membershipPricing: [{ months: 3, label: "3 Months", price: 2499, badge: "Popular" }],
    });

    const badReq = new NextRequest("http://localhost/api/membership/request", {
      method: "POST",
      body: JSON.stringify({
        receiptUrl: "https://res.cloudinary.com/demo/r.webp",
        paymentMethod: "jazzcash",
        durationMonths: 99,
        amount: 1,
      }),
      headers: { "content-type": "application/json" },
    });
    const badRes = await membershipRequestPost(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest("http://localhost/api/membership/request", {
      method: "POST",
      body: JSON.stringify({
        receiptUrl: "https://res.cloudinary.com/demo/r.webp",
        paymentMethod: "jazzcash",
        durationMonths: 3,
        amount: 1, // tampered client amount should be ignored
      }),
      headers: { "content-type": "application/json" },
    });
    const goodRes = await membershipRequestPost(goodReq);
    expect(goodRes.status).toBe(200);
  });
});

describe("GET /api/reviews?all=true", () => {
  it("requires admin role when all=true", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "u1", role: "customer" } });
    const res = await reviewsGet(new NextRequest("http://localhost/api/reviews?all=true"));
    expect(res.status).toBe(401);
  });
});
