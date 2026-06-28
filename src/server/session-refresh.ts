import { NextRequest, NextResponse } from "next/server";

import { COOKIE_POLICY, HTTP_STATUS } from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import { ERROR_CODES, AppError } from "@/server/errors";
import {
  refreshSessionTokens,
  type LoginResult,
} from "@/server/services/auth-service";
import {
  getRefreshTokenFromRequest,
  getSessionTokensFromRequest,
  setSessionCookies,
} from "@/server/session";
import type { SessionTokens } from "@/types/auth";

interface SessionOperationResult<TData> {
  data: TData;
  refreshedSession: LoginResult | null;
}

type SessionOperation<TData> = (tokens: SessionTokens) => Promise<TData>;

const AUTHENTICATION_FAILURE_STATUSES = [
  HTTP_STATUS.BAD_REQUEST,
  HTTP_STATUS.UNAUTHORIZED,
  HTTP_STATUS.FORBIDDEN,
] as const;

const REFRESH_SKEW_MS =
  COOKIE_POLICY.ACCESS_TOKEN_REFRESH_SKEW_SECONDS * 1_000;

// Coalesces concurrent refreshes that share the same refresh token so that
// N parallel callers issue a single upstream token exchange. WSO2 rotates the
// refresh token on use, so without this guard the losing requests would race
// and fail with 4xx, surfacing as transient "please sign in" errors in the UI.
const inflightRefreshes = new Map<string, Promise<LoginResult>>();

export class LoginRequiredError extends AppError {
  constructor() {
    super(
      ERROR_CODES.UNAUTHORIZED,
      LANGUAGE.errors.loginRequired,
      HTTP_STATUS.UNAUTHORIZED
    );
    this.name = "LoginRequiredError";
  }
}

export async function runWithSessionRefresh<TData>(
  request: NextRequest,
  operation: SessionOperation<TData>
): Promise<SessionOperationResult<TData>> {
  const initialTokens = getSessionTokensFromRequest(request);

  if (!initialTokens) {
    const refreshToken = getRefreshTokenFromRequest(request);

    if (!refreshToken) {
      throw new LoginRequiredError();
    }

    const refreshedSession = await refreshSessionOrThrow(refreshToken);

    return {
      data: await operation(refreshedSession.tokens),
      refreshedSession,
    };
  }

  if (
    shouldRefreshProactively(initialTokens) &&
    initialTokens.refreshToken
  ) {
    const refreshedSession = await refreshSessionOrThrow(
      initialTokens.refreshToken
    );

    return {
      data: await operation(refreshedSession.tokens),
      refreshedSession,
    };
  }

  try {
    return {
      data: await operation(initialTokens),
      refreshedSession: null,
    };
  } catch (error) {
    if (!isUnauthorizedError(error) || !initialTokens.refreshToken) {
      throw error;
    }

    const refreshedSession = await refreshSessionOrThrow(
      initialTokens.refreshToken
    );

    return {
      data: await operation(refreshedSession.tokens),
      refreshedSession,
    };
  }
}

export function createSessionJsonResponse<TData>(
  result: SessionOperationResult<TData>,
  init?: ResponseInit
): NextResponse<TData> {
  const response = NextResponse.json(result.data, init);

  if (result.refreshedSession) {
    setSessionCookies(
      response,
      result.refreshedSession.tokens,
      result.refreshedSession.maxAgeSeconds
    );
  }

  return response;
}

function shouldRefreshProactively(tokens: SessionTokens): boolean {
  if (!tokens.accessTokenExpiresAt) {
    return false;
  }
  return tokens.accessTokenExpiresAt - Date.now() <= REFRESH_SKEW_MS;
}

async function refreshSessionOrThrow(
  refreshToken: string
): Promise<LoginResult> {
  const existing = inflightRefreshes.get(refreshToken);
  if (existing) {
    return existing;
  }

  const inflight = refreshSessionTokens(refreshToken)
    .catch((error) => {
      if (isAuthenticationFailure(error)) {
        throw new LoginRequiredError();
      }
      throw error;
    })
    .finally(() => {
      inflightRefreshes.delete(refreshToken);
    });

  inflightRefreshes.set(refreshToken, inflight);
  return inflight;
}

function isUnauthorizedError(error: unknown): error is AppError {
  return (
    error instanceof AppError &&
    error.statusCode === HTTP_STATUS.UNAUTHORIZED
  );
}

function isAuthenticationFailure(error: unknown): error is AppError {
  return (
    error instanceof AppError &&
    AUTHENTICATION_FAILURE_STATUSES.some(
      (statusCode) => statusCode === error.statusCode
    )
  );
}
