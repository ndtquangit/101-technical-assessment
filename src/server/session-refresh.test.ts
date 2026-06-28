import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { COOKIE_NAMES, HTTP_STATUS } from "@/config/constants";
import { ERROR_CODES, AppError } from "@/server/errors";
import { refreshSessionTokens } from "@/server/services/auth-service";
import { runWithSessionRefresh } from "@/server/session-refresh";
import type { LoginResult } from "@/server/services/auth-service";
import type { AuthenticatedUser, SessionTokens } from "@/types/auth";

vi.mock("@/server/services/auth-service", () => ({
  refreshSessionTokens: vi.fn(),
}));

const ACCESS_TOKEN = "access-token";
const ORG_TOKEN = "org-token";
const REFRESH_TOKEN = "refresh-token";
const NEW_ACCESS_TOKEN = "new-access-token";
const NEW_ORG_TOKEN = "new-org-token";
const NEW_REFRESH_TOKEN = "new-refresh-token";
const ACCESS_EXPIRES_IN_SECONDS = 3_600;

const AUTHENTICATED_USER: AuthenticatedUser = {
  userId: "user-id",
  username: "user",
  firstName: "Test",
  lastName: "User",
  displayName: "Test User",
  organisationId: "organisation-id",
  organisationName: "Organisation",
  roleName: "Admin",
};

const REFRESHED_SESSION: LoginResult = {
  tokens: {
    accessToken: NEW_ACCESS_TOKEN,
    orgToken: NEW_ORG_TOKEN,
    refreshToken: NEW_REFRESH_TOKEN,
  },
  maxAgeSeconds: ACCESS_EXPIRES_IN_SECONDS,
  user: AUTHENTICATED_USER,
};

const refreshSessionTokensMock = vi.mocked(refreshSessionTokens);

describe("session refresh", () => {
  beforeEach(() => {
    refreshSessionTokensMock.mockReset();
  });

  it("refreshes and retries once when an authenticated operation returns unauthorized", async () => {
    refreshSessionTokensMock.mockResolvedValue(REFRESHED_SESSION);
    const operation = vi
      .fn<(tokens: SessionTokens) => Promise<string>>()
      .mockRejectedValueOnce(
        new AppError(ERROR_CODES.UPSTREAM, "expired", HTTP_STATUS.UNAUTHORIZED)
      )
      .mockResolvedValueOnce("ok");

    const result = await runWithSessionRefresh(
      createRequestWithCookies({
        [COOKIE_NAMES.ACCESS_TOKEN]: ACCESS_TOKEN,
        [COOKIE_NAMES.ORG_TOKEN]: ORG_TOKEN,
        [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
      }),
      operation
    );

    expect(refreshSessionTokensMock).toHaveBeenCalledWith(REFRESH_TOKEN);
    expect(operation).toHaveBeenCalledTimes(2);
    expect(operation).toHaveBeenNthCalledWith(1, {
      accessToken: ACCESS_TOKEN,
      orgToken: ORG_TOKEN,
      refreshToken: REFRESH_TOKEN,
    });
    expect(operation).toHaveBeenNthCalledWith(2, REFRESHED_SESSION.tokens);
    expect(result).toEqual({
      data: "ok",
      refreshedSession: REFRESHED_SESSION,
    });
  });

  it("uses the refresh cookie when access cookies are no longer present", async () => {
    refreshSessionTokensMock.mockResolvedValue(REFRESHED_SESSION);
    const operation = vi
      .fn<(tokens: SessionTokens) => Promise<string>>()
      .mockResolvedValue("ok");

    const result = await runWithSessionRefresh(
      createRequestWithCookies({
        [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
      }),
      operation
    );

    expect(refreshSessionTokensMock).toHaveBeenCalledWith(REFRESH_TOKEN);
    expect(operation).toHaveBeenCalledWith(REFRESHED_SESSION.tokens);
    expect(result.refreshedSession).toBe(REFRESHED_SESSION);
  });

  it("refreshes proactively when the access token is about to expire", async () => {
    refreshSessionTokensMock.mockResolvedValue(REFRESHED_SESSION);
    const operation = vi
      .fn<(tokens: SessionTokens) => Promise<string>>()
      .mockResolvedValue("ok");

    // Expires in 5s, well inside the proactive refresh skew window.
    const expiresAt = Date.now() + 5_000;

    const result = await runWithSessionRefresh(
      createRequestWithCookies({
        [COOKIE_NAMES.ACCESS_TOKEN]: ACCESS_TOKEN,
        [COOKIE_NAMES.ORG_TOKEN]: ORG_TOKEN,
        [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
        [COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT]: String(expiresAt),
      }),
      operation
    );

    expect(refreshSessionTokensMock).toHaveBeenCalledTimes(1);
    expect(refreshSessionTokensMock).toHaveBeenCalledWith(REFRESH_TOKEN);
    expect(operation).toHaveBeenCalledTimes(1);
    expect(operation).toHaveBeenCalledWith(REFRESHED_SESSION.tokens);
    expect(result.refreshedSession).toBe(REFRESHED_SESSION);
  });

  it("coalesces concurrent refreshes that share the same refresh token", async () => {
    let resolveRefresh: ((value: LoginResult) => void) | undefined;
    refreshSessionTokensMock.mockImplementation(
      () =>
        new Promise<LoginResult>((resolve) => {
          resolveRefresh = resolve;
        })
    );

    const operation = vi
      .fn<(tokens: SessionTokens) => Promise<string>>()
      .mockResolvedValue("ok");

    const request = () =>
      runWithSessionRefresh(
        createRequestWithCookies({
          [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
        }),
        operation
      );

    const pending = Promise.all([request(), request(), request()]);

    // Allow microtasks to settle so all three callers enter the refresh path
    // before it resolves.
    await Promise.resolve();
    resolveRefresh?.(REFRESHED_SESSION);

    const results = await pending;

    expect(refreshSessionTokensMock).toHaveBeenCalledTimes(1);
    expect(operation).toHaveBeenCalledTimes(3);
    for (const result of results) {
      expect(result.refreshedSession).toBe(REFRESHED_SESSION);
    }
  });
});

function createRequestWithCookies(cookies: Record<string, string>): NextRequest {
  return new NextRequest("https://simple-invoice.test/api/invoices", {
    headers: {
      cookie: Object.entries(cookies)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    },
  });
}
