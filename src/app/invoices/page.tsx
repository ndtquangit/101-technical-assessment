import { redirect } from "next/navigation";

import { APP_ROUTES } from "@/config/constants";
import { InvoicesPageClient } from "@/app/invoices/page-client";
import { hasServerSession } from "@/server/session";

export default async function InvoicesPage() {
  if (!(await hasServerSession())) {
    redirect(APP_ROUTES.LOGIN);
  }

  return <InvoicesPageClient />;
}
