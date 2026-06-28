export interface AuthenticatedUser {
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  displayName: string;
  organisationId: string;
  organisationName: string;
  roleName: string;
}

export interface LoginResponse {
  user: AuthenticatedUser;
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthenticatedUser | null;
}

export interface SessionTokens {
  accessToken: string;
  orgToken: string;
  refreshToken?: string;
  accessTokenExpiresAt?: number;
}
