import { NextRequest, NextResponse } from "next/server";

import { loginSchema } from "@/lib/validations/auth";
import { createErrorResponse, createValidationErrorResponse } from "@/server/api-response";
import {
  checkRateLimit,
  createRateLimitResponse,
  getRateLimitKey,
} from "@/server/rate-limit";
import { loginWithPassword } from "@/server/services/auth-service";
import { setSessionCookies } from "@/server/session";

const LOGIN_RATE_LIMIT = { limit: 10, windowMs: 15 * 60 * 1_000 };

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimitResult = checkRateLimit(
    getRateLimitKey(request, "login"),
    LOGIN_RATE_LIMIT
  );
  if (!rateLimitResult.allowed) {
    return createRateLimitResponse(rateLimitResult.retryAfterSeconds);
  }

  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return createValidationErrorResponse(parsed.error);
    }

    const loginResult = await loginWithPassword(parsed.data);
    const response = NextResponse.json({ user: loginResult.user });
    setSessionCookies(response, loginResult.tokens, loginResult.maxAgeSeconds);

    return response;
  } catch (error) {
    return createErrorResponse(error);
  }
}
