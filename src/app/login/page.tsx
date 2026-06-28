import { redirect } from "next/navigation";

import { APP_ROUTES } from "@/config/constants";
import { LoginPageClient } from "@/app/login/page-client";
import { hasServerSession } from "@/server/session";

export default async function LoginPage() {
  if (await hasServerSession()) {
    redirect(APP_ROUTES.INVOICES);
  }

  return <LoginPageClient />;
}
