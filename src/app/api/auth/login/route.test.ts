import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { COOKIE_NAMES, HTTP_STATUS } from "@/config/constants";
import { ERROR_CODES, AppError } from "@/server/errors";
import { loginWithPassword } from "@/server/services/auth-service";
import { POST } from "@/app/api/auth/login/route";
import type { AuthenticatedUser } from "@/types/auth";
import type { LoginResult } from "@/server/services/auth-service";

vi.mock("@/server/services/auth-service", () => ({
  loginWithPassword: vi.fn(),
}));

const loginWithPasswordMock = vi.mocked(loginWithPassword);

const USER: AuthenticatedUser = {
  userId: "user-id",
  username: "94756921275",
  firstName: "Test",
  lastName: "User",
  displayName: "Test User",
  organisationId: "organisation-id",
  organisationName: "Organisation",
  roleName: "Admin",
};

const SUCCESS_RESULT: LoginResult = {
  tokens: {
    accessToken: "access-token",
    orgToken: "org-token",
    refreshToken: "refresh-token",
  },
  maxAgeSeconds: 3_600,
  user: USER,
};

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    loginWithPasswordMock.mockReset();
  });

  it("returns 400 with validation details when the body is malformed", async () => {
    const response = await POST(jsonRequest({ username: "" }));

    expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
    const body = await response.json();
    expect(body.code).toBe(ERROR_CODES.VALIDATION);
    expect(body.details.length).toBeGreaterThan(0);
    expect(loginWithPasswordMock).not.toHaveBeenCalled();
  });

  it("sets httpOnly session cookies and returns the user on success", async () => {
    loginWithPasswordMock.mockResolvedValue(SUCCESS_RESULT);

    const response = await POST(
      jsonRequest({ username: USER.username, password: "Password@12345" })
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ user: USER });

    const setCookieHeader = response.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(COOKIE_NAMES.ACCESS_TOKEN);
    expect(setCookieHeader).toContain(COOKIE_NAMES.ORG_TOKEN);
    expect(setCookieHeader).toContain(COOKIE_NAMES.REFRESH_TOKEN);
    expect(setCookieHeader).toContain(COOKIE_NAMES.ACCESS_TOKEN_EXPIRES_AT);
    expect(setCookieHeader.toLowerCase()).toContain("httponly");
    expect(setCookieHeader.toLowerCase()).toContain("samesite=lax");
  });

  it("translates upstream auth failures into structured error responses", async () => {
    loginWithPasswordMock.mockRejectedValue(
      new AppError(
        ERROR_CODES.UPSTREAM,
        "Invalid credentials",
        HTTP_STATUS.UNAUTHORIZED
      )
    );

    const response = await POST(
      jsonRequest({ username: USER.username, password: "wrong-password" })
    );

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    const body = await response.json();
    expect(body.code).toBe(ERROR_CODES.UPSTREAM);
    expect(body.message).toBe("Invalid credentials");

    const setCookieHeader = response.headers.get("set-cookie");
    expect(setCookieHeader).toBeNull();
  });
});

function jsonRequest(body: unknown): NextRequest {
  return new NextRequest("https://simple-invoice.test/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
