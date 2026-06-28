import { z } from "zod";

import {
  AUTH_GRANT,
  CONTENT_TYPES,
  HTTP_HEADERS,
  HTTP_STATUS,
  UPSTREAM_API_PATHS,
} from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import type { LoginInput } from "@/lib/validations/auth";
import { getServerEnv } from "@/server/env";
import { ERROR_CODES, AppError } from "@/server/errors";
import { createBearerHeaders, requestUpstream } from "@/server/upstream";
import type { AuthenticatedUser, SessionTokens } from "@/types/auth";

const tokenResponseSchema = z
  .object({
    access_token: z.string().min(1),
    expires_in: z.number().int().positive(),
    refresh_token: z.string().min(1).optional(),
  })
  .passthrough();

const membershipSchema = z
  .object({
    organisationId: z.string().default(""),
    organisationName: z.string().default(""),
    roleName: z.string().default(""),
    token: z.string().min(1),
  })
  .passthrough();

const userProfileDataSchema = z
  .object({
    userId: z.string().default(""),
    userName: z.string().default(""),
    firstName: z.string().nullable().optional().default(""),
    lastName: z.string().nullable().optional().default(""),
    memberships: z.array(membershipSchema).min(1),
  })
  .passthrough();

const wrappedUserProfileResponseSchema = z.object({
  data: userProfileDataSchema,
});

const userProfileResponseSchema = z.union([
  wrappedUserProfileResponseSchema,
  userProfileDataSchema,
]);

type TokenResponse = z.infer<typeof tokenResponseSchema>;
type WrappedUserProfileResponse = z.infer<typeof wrappedUserProfileResponseSchema>;
type UserProfileResponse = z.infer<typeof userProfileResponseSchema>;
type UserProfileData = z.infer<typeof userProfileDataSchema>;

export interface LoginResult {
  tokens: SessionTokens;
  maxAgeSeconds: number;
  user: AuthenticatedUser;
}

export async function loginWithPassword(input: LoginInput): Promise<LoginResult> {
  const tokenResponse = await fetchAppAccessToken(input);
  const profile = await fetchUserProfile(tokenResponse.access_token);
  const profileData = unwrapUserProfile(profile);
  const primaryMembership = getPrimaryMembership(profileData);

  return {
    tokens: {
      accessToken: tokenResponse.access_token,
      orgToken: primaryMembership.token,
      refreshToken: tokenResponse.refresh_token,
    },
    maxAgeSeconds: tokenResponse.expires_in,
    user: mapAuthenticatedUser(profileData),
  };
}

export async function refreshSessionTokens(
  refreshToken: string
): Promise<LoginResult> {
  const tokenResponse = await fetchRefreshedAccessToken(refreshToken);
  const profile = await fetchUserProfile(tokenResponse.access_token);
  const profileData = unwrapUserProfile(profile);
  const primaryMembership = getPrimaryMembership(profileData);

  return {
    tokens: {
      accessToken: tokenResponse.access_token,
      orgToken: primaryMembership.token,
      refreshToken: tokenResponse.refresh_token ?? refreshToken,
    },
    maxAgeSeconds: tokenResponse.expires_in,
    user: mapAuthenticatedUser(profileData),
  };
}

export async function getAuthenticatedUser(
  tokens: SessionTokens
): Promise<AuthenticatedUser> {
  const profile = await fetchUserProfile(tokens.accessToken);
  return mapAuthenticatedUser(unwrapUserProfile(profile));
}

async function fetchAppAccessToken(input: LoginInput): Promise<TokenResponse> {
  const env = getServerEnv();
  const body = new URLSearchParams({
    client_id: env.AUTH_CLIENT_ID,
    client_secret: env.AUTH_CLIENT_SECRET,
    grant_type: AUTH_GRANT.PASSWORD,
    scope: AUTH_GRANT.SCOPE_OPENID,
    username: input.username,
    password: input.password,
  });

  return requestUpstream({
    baseUrl: env.AUTH_BASE_URL,
    path: UPSTREAM_API_PATHS.TOKEN,
    method: "POST",
    headers: {
      [HTTP_HEADERS.CONTENT_TYPE]: CONTENT_TYPES.FORM_URLENCODED,
    },
    body,
    schema: tokenResponseSchema,
  });
}

async function fetchRefreshedAccessToken(
  refreshToken: string
): Promise<TokenResponse> {
  const env = getServerEnv();
  const body = new URLSearchParams({
    client_id: env.AUTH_CLIENT_ID,
    client_secret: env.AUTH_CLIENT_SECRET,
    grant_type: AUTH_GRANT.REFRESH_TOKEN,
    refresh_token: refreshToken,
  });

  return requestUpstream({
    baseUrl: env.AUTH_BASE_URL,
    path: UPSTREAM_API_PATHS.TOKEN,
    method: "POST",
    headers: {
      [HTTP_HEADERS.CONTENT_TYPE]: CONTENT_TYPES.FORM_URLENCODED,
    },
    body,
    schema: tokenResponseSchema,
  });
}

async function fetchUserProfile(accessToken: string): Promise<UserProfileResponse> {
  const env = getServerEnv();

  return requestUpstream({
    baseUrl: env.API_BASE_URL,
    path: UPSTREAM_API_PATHS.USER_PROFILE,
    method: "GET",
    headers: createBearerHeaders(accessToken, {
      [HTTP_HEADERS.CONTENT_TYPE]: CONTENT_TYPES.JSON,
    }),
    schema: userProfileResponseSchema,
  });
}

function unwrapUserProfile(response: UserProfileResponse): UserProfileData {
  return isWrappedUserProfileResponse(response) ? response.data : response;
}

function isWrappedUserProfileResponse(
  response: UserProfileResponse
): response is WrappedUserProfileResponse {
  const candidate = response as { data?: unknown };
  return Boolean(
    candidate.data &&
      typeof candidate.data === "object" &&
      "memberships" in candidate.data
  );
}

function mapAuthenticatedUser(profile: UserProfileData): AuthenticatedUser {
  const primaryMembership = getPrimaryMembership(profile);

  const firstName = profile.firstName ?? "";
  const lastName = profile.lastName ?? "";
  const displayName = [firstName, lastName]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" ");

  return {
    userId: profile.userId,
    username: profile.userName,
    firstName,
    lastName,
    displayName: displayName || profile.userName || LANGUAGE.common.authenticatedUser,
    organisationId: primaryMembership.organisationId,
    organisationName: primaryMembership.organisationName,
    roleName: primaryMembership.roleName,
  };
}

function getPrimaryMembership(
  profile: UserProfileData
): UserProfileData["memberships"][number] {
  const primaryMembership = profile.memberships[0];

  if (!primaryMembership?.token) {
    throw new AppError(
      ERROR_CODES.UNAUTHORIZED,
      LANGUAGE.errors.missingOrganisationToken,
      HTTP_STATUS.UNAUTHORIZED
    );
  }

  return primaryMembership;
}
