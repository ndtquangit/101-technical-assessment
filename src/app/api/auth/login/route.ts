import { NextRequest, NextResponse } from "next/server";

import { loginSchema } from "@/lib/validations/auth";
import { createErrorResponse, createValidationErrorResponse } from "@/server/api-response";
import { loginWithPassword } from "@/server/services/auth-service";
import { setSessionCookies } from "@/server/session";

export async function POST(request: NextRequest): Promise<NextResponse> {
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
