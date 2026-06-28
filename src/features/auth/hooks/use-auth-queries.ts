"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { INTERNAL_API_ROUTES, QUERY_KEYS } from "@/config/constants";
import { requestJson } from "@/lib/api-client";
import type { LoginInput } from "@/lib/validations/auth";
import type { LoginResponse, SessionResponse } from "@/types/auth";

interface UseLoginMutationOptions {
  onAuthenticated: (response: LoginResponse) => void;
}

interface UseLogoutMutationOptions {
  onLoggedOut: () => void;
}

// Session info rarely changes within a tab lifetime, and the server already
// keeps tokens fresh via the BFF refresh flow. Avoid refetching on every focus
// to prevent transient flicker between cached and revalidated states.
const SESSION_QUERY_STALE_TIME_MS = 5 * 60 * 1_000;

export function useSessionQuery(enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.SESSION,
    queryFn: () =>
      requestJson<SessionResponse>(INTERNAL_API_ROUTES.SESSION, {
        method: "GET",
      }),
    enabled,
    staleTime: SESSION_QUERY_STALE_TIME_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useLoginMutation({
  onAuthenticated,
}: UseLoginMutationOptions) {
  return useMutation({
    mutationFn: login,
    onSuccess: onAuthenticated,
  });
}

export function useLogoutMutation({ onLoggedOut }: UseLogoutMutationOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      onLoggedOut();
      queryClient.clear();
    },
  });
}

async function login(values: LoginInput): Promise<LoginResponse> {
  return requestJson<LoginResponse, LoginInput>(INTERNAL_API_ROUTES.LOGIN, {
    method: "POST",
    body: values,
  });
}

async function logout(): Promise<{ success: boolean }> {
  return requestJson<{ success: boolean }>(INTERNAL_API_ROUTES.LOGOUT, {
    method: "POST",
  });
}
