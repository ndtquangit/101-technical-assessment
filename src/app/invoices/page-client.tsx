"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { APP_ROUTES } from "@/config/constants";
import {
  useLogoutMutation,
  useSessionQuery,
} from "@/features/auth/hooks/use-auth-queries";
import { InvoiceDashboard } from "@/features/invoices/invoice-dashboard";

export function InvoicesPageClient() {
  const router = useRouter();
  const sessionQuery = useSessionQuery(true);
  const logoutMutation = useLogoutMutation({
    onLoggedOut: () => router.replace(APP_ROUTES.LOGIN),
  });

  useEffect(() => {
    if (sessionQuery.isError || sessionQuery.data?.authenticated === false) {
      router.replace(APP_ROUTES.LOGIN);
    }
  }, [router, sessionQuery.data?.authenticated, sessionQuery.isError]);

  return (
    <InvoiceDashboard
      session={sessionQuery.data ?? null}
      sessionLoading={sessionQuery.isLoading}
      onLogout={() => logoutMutation.mutate()}
      logoutLoading={logoutMutation.isPending}
    />
  );
}
