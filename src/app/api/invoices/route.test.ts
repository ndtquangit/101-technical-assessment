import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  COOKIE_NAMES,
  HTTP_STATUS,
  INVOICE_ORDERING,
  INVOICE_PAGING,
  INVOICE_SORT_BY,
  INVOICE_STATUS_FILTER,
} from "@/config/constants";
import { ERROR_CODES, AppError } from "@/server/errors";
import { GET, POST } from "@/app/api/invoices/route";
import {
  createInvoice as createInvoiceService,
  fetchInvoices as fetchInvoicesService,
} from "@/server/services/invoice-service";
import { refreshSessionTokens } from "@/server/services/auth-service";
import { createDefaultInvoiceFormValues } from "@/lib/invoice-utils";
import type { InvoiceListResponse } from "@/types/invoice";

vi.mock("@/server/services/invoice-service", () => ({
  fetchInvoices: vi.fn(),
  createInvoice: vi.fn(),
}));

vi.mock("@/server/services/auth-service", () => ({
  refreshSessionTokens: vi.fn(),
}));

const fetchInvoicesMock = vi.mocked(fetchInvoicesService);
const createInvoiceMock = vi.mocked(createInvoiceService);
const refreshMock = vi.mocked(refreshSessionTokens);

const ACCESS_TOKEN = "access-token";
const ORG_TOKEN = "org-token";
const REFRESH_TOKEN = "refresh-token";

const LIST_RESPONSE: InvoiceListResponse = {
  invoices: [],
  paging: {
    pageNumber: INVOICE_PAGING.FIRST_PAGE,
    pageSize: INVOICE_PAGING.DEFAULT_PAGE_SIZE,
    totalRecords: 0,
    totalPages: 1,
  },
};

describe("GET /api/invoices", () => {
  beforeEach(() => {
    fetchInvoicesMock.mockReset();
    refreshMock.mockReset();
  });

  it("rejects unauthenticated requests with a structured 401", async () => {
    const response = await GET(buildRequest("/api/invoices", {}));

    expect(response.status).toBe(HTTP_STATUS.UNAUTHORIZED);
    const body = await response.json();
    expect(body.code).toBe(ERROR_CODES.UNAUTHORIZED);
    expect(fetchInvoicesMock).not.toHaveBeenCalled();
  });

  it("rejects malformed query parameters with a 400 validation response", async () => {
    const response = await GET(
      buildRequest("/api/invoices?pageSize=999", authenticatedCookies())
    );

    expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
    const body = await response.json();
    expect(body.code).toBe(ERROR_CODES.VALIDATION);
    expect(fetchInvoicesMock).not.toHaveBeenCalled();
  });

  it("delegates to fetchInvoices with the parsed query and returns the list payload", async () => {
    fetchInvoicesMock.mockResolvedValue(LIST_RESPONSE);

    const response = await GET(
      buildRequest(
        `/api/invoices?sortBy=${INVOICE_SORT_BY.CREATED_DATE}&ordering=${INVOICE_ORDERING.DESCENDING}&pageNum=1&pageSize=10&keyword=&status=${INVOICE_STATUS_FILTER.ALL}&fromDate=&toDate=`,
        authenticatedCookies()
      )
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(LIST_RESPONSE);

    expect(fetchInvoicesMock).toHaveBeenCalledTimes(1);
    const [tokens, parsedQuery] = fetchInvoicesMock.mock.calls[0];
    expect(tokens.accessToken).toBe(ACCESS_TOKEN);
    expect(tokens.orgToken).toBe(ORG_TOKEN);
    expect(parsedQuery.sortBy).toBe(INVOICE_SORT_BY.CREATED_DATE);
    expect(parsedQuery.pageSize).toBe(10);
  });

  it("retries with refreshed tokens when the upstream returns 401", async () => {
    fetchInvoicesMock
      .mockRejectedValueOnce(
        new AppError(ERROR_CODES.UPSTREAM, "expired", HTTP_STATUS.UNAUTHORIZED)
      )
      .mockResolvedValueOnce(LIST_RESPONSE);

    refreshMock.mockResolvedValue({
      tokens: {
        accessToken: "new-access",
        orgToken: "new-org",
        refreshToken: "new-refresh",
      },
      maxAgeSeconds: 3_600,
      user: {
        userId: "id",
        username: "u",
        firstName: "",
        lastName: "",
        displayName: "u",
        organisationId: "org",
        organisationName: "org",
        roleName: "role",
      },
    });

    const response = await GET(
      buildRequest(
        "/api/invoices?sortBy=CREATED_DATE&ordering=DESCENDING&pageNum=1&pageSize=10",
        authenticatedCookies()
      )
    );

    expect(response.status).toBe(200);
    expect(refreshMock).toHaveBeenCalledWith(REFRESH_TOKEN);
    expect(fetchInvoicesMock).toHaveBeenCalledTimes(2);

    const setCookieHeader = response.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(COOKIE_NAMES.ACCESS_TOKEN);
  });
});

describe("POST /api/invoices", () => {
  beforeEach(() => {
    createInvoiceMock.mockReset();
  });

  it("rejects invalid bodies with a 400 validation response", async () => {
    const response = await POST(
      buildRequest("/api/invoices", authenticatedCookies(), {
        method: "POST",
        body: JSON.stringify({ invoiceNumber: "" }),
      })
    );

    expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
    const body = await response.json();
    expect(body.code).toBe(ERROR_CODES.VALIDATION);
    expect(createInvoiceMock).not.toHaveBeenCalled();
  });

  it("creates the invoice and returns 201 with the confirmation payload", async () => {
    const validInput = {
      ...createDefaultInvoiceFormValues(new Date("2026-06-27T00:00:00Z")),
      customerFirstName: "Nguyen",
      customerLastName: "Dung",
      customerEmail: "nguyen@example.com",
      customerMobileNumber: "+6597594971",
      premise: "CT11",
      city: "Hanoi",
      county: "Hoangmai",
      postcode: "100000",
      itemName: "Honda Motor",
      itemDescription: "Honda RC150",
    };

    createInvoiceMock.mockResolvedValue({
      invoiceNumber: validInput.invoiceNumber,
      invoiceReference: validInput.invoiceReference,
      message: "Invoice has been created successfully.",
    });

    const response = await POST(
      buildRequest("/api/invoices", authenticatedCookies(), {
        method: "POST",
        body: JSON.stringify(validInput),
      })
    );

    expect(response.status).toBe(HTTP_STATUS.CREATED);
    const body = await response.json();
    expect(body.invoiceNumber).toBe(validInput.invoiceNumber);
    expect(createInvoiceMock).toHaveBeenCalledTimes(1);
  });
});

function authenticatedCookies(): Record<string, string> {
  return {
    [COOKIE_NAMES.ACCESS_TOKEN]: ACCESS_TOKEN,
    [COOKIE_NAMES.ORG_TOKEN]: ORG_TOKEN,
    [COOKIE_NAMES.REFRESH_TOKEN]: REFRESH_TOKEN,
  };
}

interface BuildRequestInit {
  method?: string;
  body?: string;
  headers?: HeadersInit;
}

function buildRequest(
  path: string,
  cookies: Record<string, string>,
  init?: BuildRequestInit
): NextRequest {
  const headers = new Headers(init?.headers ?? {});
  const cookieHeader = Object.entries(cookies)
    .map(([key, value]) => `${key}=${value}`)
    .join("; ");
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  return new NextRequest(`https://simple-invoice.test${path}`, {
    method: init?.method,
    body: init?.body,
    headers,
  });
}
