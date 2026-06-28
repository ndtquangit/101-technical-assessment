import { redirect } from "next/navigation";

import { APP_ROUTES } from "@/config/constants";
import { hasServerSession } from "@/server/session";

export default async function Home() {
  redirect((await hasServerSession()) ? APP_ROUTES.INVOICES : APP_ROUTES.LOGIN);
}
