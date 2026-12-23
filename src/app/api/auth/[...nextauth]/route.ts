import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { authRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const handler = NextAuth(authOptions);

export { handler as GET };

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  if (req.nextUrl.pathname.includes("/callback/credentials")) {
    const limit = authRateLimiter.check(getClientIp(req.headers));
    if (!limit.allowed) {
      return rateLimitResponse(limit.retryAfterSec);
    }
  }
  return handler(req, context);
}
