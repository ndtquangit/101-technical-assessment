import { NextRequest, NextResponse } from "next/server";

import { HTTP_STATUS } from "@/config/constants";
import {
  createInvoiceSchema,
  invoiceQuerySchema,
} from "@/lib/validations/invoice";
import {
  createErrorResponse,
  createValidationErrorResponse,
} from "@/server/api-response";
import {
  createInvoice,
  fetchInvoices,
} from "@/server/services/invoice-service";
import {
  createSessionJsonResponse,
  runWithSessionRefresh,
} from "@/server/session-refresh";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = invoiceQuerySchema.safeParse(rawQuery);

    if (!parsed.success) {
      return createValidationErrorResponse(parsed.error);
    }

    return createSessionJsonResponse(
      await runWithSessionRefresh(request, (tokens) =>
        fetchInvoices(tokens, parsed.data)
      )
    );
  } catch (error) {
    return createErrorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createInvoiceSchema.safeParse(body);

    if (!parsed.success) {
      return createValidationErrorResponse(parsed.error);
    }

    return createSessionJsonResponse(
      await runWithSessionRefresh(request, (tokens) =>
        createInvoice(tokens, parsed.data)
      ),
      { status: HTTP_STATUS.CREATED }
    );
  } catch (error) {
    return createErrorResponse(error);
  }
}
