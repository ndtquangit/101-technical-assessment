"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { APP_ROUTES, QUERY_KEYS } from "@/config/constants";
import { LoginForm } from "@/features/auth/login-form";
import type { LoginResponse, SessionResponse } from "@/types/auth";

export function LoginPageClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <LoginForm
      onAuthenticated={(response: LoginResponse) => {
        queryClient.setQueryData<SessionResponse>(QUERY_KEYS.SESSION, {
          authenticated: true,
          user: response.user,
        });
        router.replace(APP_ROUTES.INVOICES);
      }}
    />
  );
}
