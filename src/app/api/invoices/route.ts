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
  checkRateLimit,
  createRateLimitResponse,
  getRateLimitKey,
} from "@/server/rate-limit";
import {
  createInvoice,
  fetchInvoices,
} from "@/server/services/invoice-service";
import {
  createSessionJsonResponse,
  runWithSessionRefresh,
} from "@/server/session-refresh";

const INVOICES_RATE_LIMIT = { limit: 60, windowMs: 60 * 1_000 };

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rateLimitResult = checkRateLimit(
    getRateLimitKey(request, "invoices"),
    INVOICES_RATE_LIMIT
  );
  if (!rateLimitResult.allowed) {
    return createRateLimitResponse(rateLimitResult.retryAfterSeconds);
  }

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
  const rateLimitResult = checkRateLimit(
    getRateLimitKey(request, "invoices"),
    INVOICES_RATE_LIMIT
  );
  if (!rateLimitResult.allowed) {
    return createRateLimitResponse(rateLimitResult.retryAfterSeconds);
  }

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
