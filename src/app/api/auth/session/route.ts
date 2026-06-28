import { NextRequest, NextResponse } from "next/server";

import { createErrorResponse } from "@/server/api-response";
import { getAuthenticatedUser } from "@/server/services/auth-service";
import {
  clearSessionCookies,
  getRefreshTokenFromRequest,
  getSessionTokensFromRequest,
} from "@/server/session";
import {
  createSessionJsonResponse,
  LoginRequiredError,
  runWithSessionRefresh,
} from "@/server/session-refresh";
import type { SessionResponse } from "@/types/auth";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const tokens = getSessionTokensFromRequest(request);
  const refreshToken = getRefreshTokenFromRequest(request);

  if (!tokens && !refreshToken) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  try {
    const result = await runWithSessionRefresh<SessionResponse>(
      request,
      async (sessionTokens) => ({
        authenticated: true,
        user: await getAuthenticatedUser(sessionTokens),
      })
    );

    return createSessionJsonResponse(result);
  } catch (error) {
    const response = createErrorResponse(error);
    // Only nuke cookies when the refresh token itself is no longer usable.
    // Transient upstream / network errors should leave the session intact so
    // the next request can succeed without forcing the user to sign in again.
    if (error instanceof LoginRequiredError) {
      clearSessionCookies(response);
    }
    return response;
  }
}
