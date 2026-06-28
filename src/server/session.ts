import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES, COOKIE_POLICY } from "@/config/constants";
import type { SessionTokens } from "@/types/auth";

const SESSION_MAX_AGE_SECONDS =
  COOKIE_POLICY.SESSION_MAX_AGE_MINUTES * COOKIE_POLICY.SECONDS_PER_MINUTE;
const MILLISECONDS_PER_SECOND = 1_000;

export async function getSessionTokensFromServerCookies(): Promise<SessionTokens | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(COOKIE_NAMES.ACCESS_TOKEN)?.value;
  const orgToken = cookieStore.get(COOKIE_NAMES.ORG_TOKEN)?.value;
  const refreshToken = cookieStore.get(COOKIE_NAMES.REFRESH_TOKEN)?.value;
  const accessTokenExpiresAt = parseExpiresAt(
    cookieStore.get(COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT)?.value
  );

  return createSessionTokens(
    accessToken,
    orgToken,
    refreshToken,
    accessTokenExpiresAt
  );
}

export function getSessionTokensFromRequest(
  request: NextRequest
): SessionTokens | null {
  const accessToken = request.cookies.get(COOKIE_NAMES.ACCESS_TOKEN)?.value;
  const orgToken = request.cookies.get(COOKIE_NAMES.ORG_TOKEN)?.value;
  const refreshToken = getRefreshTokenFromRequest(request);
  const accessTokenExpiresAt = parseExpiresAt(
    request.cookies.get(COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT)?.value
  );

  return createSessionTokens(
    accessToken,
    orgToken,
    refreshToken,
    accessTokenExpiresAt
  );
}

export function getRefreshTokenFromRequest(
  request: NextRequest
): string | undefined {
  return request.cookies.get(COOKIE_NAMES.REFRESH_TOKEN)?.value;
}

export async function hasServerSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(COOKIE_NAMES.ACCESS_TOKEN)?.value;
  const orgToken = cookieStore.get(COOKIE_NAMES.ORG_TOKEN)?.value;
  const refreshToken = cookieStore.get(COOKIE_NAMES.REFRESH_TOKEN)?.value;

  return Boolean(
    createSessionTokens(accessToken, orgToken, refreshToken, undefined) ||
      refreshToken
  );
}

export function setSessionCookies(
  response: NextResponse,
  tokens: SessionTokens,
  maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS
): void {
  const secure = process.env.NODE_ENV === "production";

  response.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: maxAgeSeconds,
  });

  response.cookies.set(COOKIE_NAMES.ORG_TOKEN, tokens.orgToken, {
    httpOnly: true,
    secure,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: maxAgeSeconds,
  });

  const expiresAt =
    tokens.accessTokenExpiresAt ??
    Date.now() + maxAgeSeconds * MILLISECONDS_PER_SECOND;

  response.cookies.set(
    COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT,
    String(expiresAt),
    {
      httpOnly: true,
      secure,
      sameSite: COOKIE_POLICY.SAME_SITE,
      path: COOKIE_POLICY.PATH,
      maxAge: SESSION_MAX_AGE_SECONDS,
    }
  );

  if (tokens.refreshToken) {
    response.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: COOKIE_POLICY.SAME_SITE,
      path: COOKIE_POLICY.PATH,
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, "", {
    httpOnly: true,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: 0,
  });
  response.cookies.set(COOKIE_NAMES.ORG_TOKEN, "", {
    httpOnly: true,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: 0,
  });
  response.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, "", {
    httpOnly: true,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: 0,
  });
  response.cookies.set(COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT, "", {
    httpOnly: true,
    sameSite: COOKIE_POLICY.SAME_SITE,
    path: COOKIE_POLICY.PATH,
    maxAge: 0,
  });
}

function createSessionTokens(
  accessToken: string | undefined,
  orgToken: string | undefined,
  refreshToken: string | undefined,
  accessTokenExpiresAt: number | undefined
): SessionTokens | null {
  if (!accessToken || !orgToken) {
    return null;
  }

  return {
    accessToken,
    orgToken,
    refreshToken,
    accessTokenExpiresAt,
  };
}

function parseExpiresAt(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
