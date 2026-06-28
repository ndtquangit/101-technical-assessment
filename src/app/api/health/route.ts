import { NextResponse } from "next/server";

import { APP } from "@/config/constants";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ status: "ok", service: APP.NAME });
}
