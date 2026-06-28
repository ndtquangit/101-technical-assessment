import { NextResponse } from "next/server";

import { clearSessionCookies } from "@/server/session";

export async function POST(): Promise<NextResponse> {
  const response = NextResponse.json({ success: true });
  clearSessionCookies(response);

  return response;
}
