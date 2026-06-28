import { z } from "zod";

import {
  CURRENCY,
  HTTP_HEADERS,
  INVOICE_ADDRESS,
  INVOICE_DEFAULTS,
  INVOICE_EXTENSION,
  INVOICE_OPERATION_MODE,
  INVOICE_PAGING,
  INVOICE_STATUS_FILTER,
  UPSTREAM_API_PATHS,
} from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import type { CreateInvoiceInput, InvoiceQueryInput } from "@/lib/validations/invoice";
import { getServerEnv } from "@/server/env";
import {
  createBearerHeaders,
  createJsonHeaders,
  requestUpstream,
} from "@/server/upstream";
import type { SessionTokens } from "@/types/auth";
import type {
  CreateInvoiceResponse,
  InvoiceListResponse,
  InvoiceStatusTone,
  InvoiceSummary,
  UpstreamInvoiceCreateRequest,
} from "@/types/invoice";
import { createPaging } from "@/lib/invoice-utils";

const invoiceStatusSchema = z
  .object({
    key: z.string().default(""),
    value: z.boolean().default(false),
  })
  .passthrough();

const upstreamInvoiceSchema = z
  .object({
    invoiceId: z.string().optional().default(""),
    invoiceNumber: z.string().optional().default(""),
    invoiceReference: z.string().optional().default(""),
    referenceNo: z.string().optional().default(""),
    description: z.string().optional().default(""),
    currency: z.string().optional().default(CURRENCY.GBP),
    totalAmount: z.coerce.number().optional().default(0),
    balanceAmount: z.coerce.number().optional().default(0),
    invoiceDate: z.string().optional().default(""),
    dueDate: z.string().optional().default(""),
    createdAt: z.string().optional().default(""),
    status: z.array(invoiceStatusSchema).optional().default([]),
    customer: z
      .object({
        firstName: z.string().optional().default(""),
        lastName: z.string().optional().default(""),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const invoiceListResponseSchema = z.object({
  data: z.array(upstreamInvoiceSchema).default([]),
  paging: z
    .object({
      pageNumber: z.coerce.number().default(INVOICE_PAGING.FIRST_PAGE),
      pageSize: z.coerce.number().default(INVOICE_PAGING.DEFAULT_PAGE_SIZE),
      totalRecords: z.coerce.number().default(0),
    })
    .default({
      pageNumber: INVOICE_PAGING.FIRST_PAGE,
      pageSize: INVOICE_PAGING.DEFAULT_PAGE_SIZE,
      totalRecords: 0,
    }),
});

const createInvoiceResponseSchema = z.unknown();

type UpstreamInvoice = z.infer<typeof upstreamInvoiceSchema>;
type UpstreamInvoiceListResponse = z.infer<typeof invoiceListResponseSchema>;

const QUERY_PARAM_KEYS = {
  SORT_BY: "sortBy",
  ORDERING: "ordering",
  PAGE_NUM: "pageNum",
  PAGE_SIZE: "pageSize",
  KEYWORD: "keyword",
  STATUS: "status",
  FROM_DATE: "fromDate",
  TO_DATE: "toDate",
} as const;

const UNKNOWN_INVOICE_ID = "unknown-invoice";
export async function fetchInvoices(
  tokens: SessionTokens,
  query: InvoiceQueryInput
): Promise<InvoiceListResponse> {
  const env = getServerEnv();
  const upstreamResponse = await requestUpstream({
    baseUrl: env.API_BASE_URL,
    path: UPSTREAM_API_PATHS.INVOICES,
    method: "GET",
    headers: createInvoiceHeaders(tokens),
    query: createInvoiceQueryParams(query),
    schema: invoiceListResponseSchema,
  });

  return mapInvoiceListResponse(upstreamResponse);
}

export async function createInvoice(
  tokens: SessionTokens,
  input: CreateInvoiceInput
): Promise<CreateInvoiceResponse> {
  const env = getServerEnv();
  const payload = createInvoicePayload(input);

  await requestUpstream({
    baseUrl: env.API_BASE_URL,
    path: UPSTREAM_API_PATHS.INVOICES,
    method: "POST",
    headers: createInvoiceHeaders(tokens, {
      ...createJsonHeaders(),
      [HTTP_HEADERS.OPERATION_MODE]: INVOICE_OPERATION_MODE.SYNC,
    }),
    body: JSON.stringify(payload),
    schema: createInvoiceResponseSchema,
  });

  return {
    invoiceNumber: input.invoiceNumber,
    invoiceReference: input.invoiceReference,
    message: LANGUAGE.invoices.createSuccess,
  };
}

function createInvoiceHeaders(
  tokens: SessionTokens,
  additionalHeaders: Record<string, string> = {}
): Record<string, string> {
  return createBearerHeaders(tokens.accessToken, {
    [HTTP_HEADERS.ORG_TOKEN]: tokens.orgToken,
    ...additionalHeaders,
  });
}

function createInvoiceQueryParams(query: InvoiceQueryInput): URLSearchParams {
  const params = new URLSearchParams({
    [QUERY_PARAM_KEYS.SORT_BY]: query.sortBy,
    [QUERY_PARAM_KEYS.ORDERING]: query.ordering,
    [QUERY_PARAM_KEYS.PAGE_NUM]: String(query.pageNum),
    [QUERY_PARAM_KEYS.PAGE_SIZE]: String(query.pageSize),
  });

  if (query.keyword) {
    params.set(QUERY_PARAM_KEYS.KEYWORD, query.keyword);
  }

  if (query.status !== INVOICE_STATUS_FILTER.ALL) {
    params.set(QUERY_PARAM_KEYS.STATUS, query.status);
  }

  if (query.fromDate) {
    params.set(QUERY_PARAM_KEYS.FROM_DATE, query.fromDate);
  }

  if (query.toDate) {
    params.set(QUERY_PARAM_KEYS.TO_DATE, query.toDate);
  }

  return params;
}

function mapInvoiceListResponse(
  response: UpstreamInvoiceListResponse
): InvoiceListResponse {
  return {
    invoices: response.data.map(mapInvoiceSummary),
    paging: createPaging(
      response.paging.pageNumber,
      response.paging.pageSize,
      response.paging.totalRecords
    ),
  };
}

function mapInvoiceSummary(invoice: UpstreamInvoice): InvoiceSummary {
  const invoiceReference = invoice.invoiceReference || invoice.referenceNo;
  const status = getPrimaryStatus(invoice.status);

  return {
    id: invoice.invoiceId || invoice.invoiceNumber || UNKNOWN_INVOICE_ID,
    invoiceNumber: invoice.invoiceNumber,
    invoiceReference,
    customerName: getCustomerName(invoice),
    description: invoice.description,
    currency: invoice.currency,
    totalAmount: invoice.totalAmount,
    balanceAmount: invoice.balanceAmount,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    createdAt: invoice.createdAt,
    status,
    statusTone: getStatusTone(status),
  };
}

function getCustomerName(invoice: UpstreamInvoice): string {
  const firstName = invoice.customer?.firstName ?? "";
  const lastName = invoice.customer?.lastName ?? "";
  const customerName = [firstName, lastName]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" ");

  return customerName || LANGUAGE.invoices.fallback.unknownCustomer;
}

function getPrimaryStatus(statuses: UpstreamInvoice["status"]): string {
  const activeStatus = statuses.find((status) => status.value);
  return (
    activeStatus?.key ||
    statuses[0]?.key ||
    LANGUAGE.invoices.fallback.unknownStatus
  );
}

function getStatusTone(status: string): InvoiceStatusTone {
  if (status === INVOICE_STATUS_FILTER.PAID) {
    return "success";
  }

  if (status === INVOICE_STATUS_FILTER.OVERDUE) {
    return "danger";
  }

  if (status === INVOICE_STATUS_FILTER.DUE) {
    return "warning";
  }

  return "neutral";
}

function createInvoicePayload(
  input: CreateInvoiceInput
): UpstreamInvoiceCreateRequest {
  return {
    invoices: [
      {
        bankAccount: {
          bankId: INVOICE_DEFAULTS.BANK_ID,
          sortCode: input.bankSortCode,
          accountNumber: input.bankAccountNumber,
          accountName: input.bankAccountName,
        },
        customer: {
          firstName: input.customerFirstName,
          lastName: input.customerLastName,
          contact: {
            email: input.customerEmail,
            mobileNumber: input.customerMobileNumber,
          },
          addresses: [
            {
              premise: input.premise,
              countryCode: input.countryCode,
              postcode: input.postcode,
              county: input.county,
              city: input.city,
              addressType: INVOICE_ADDRESS.BILLING_TYPE,
            },
          ],
        },
        documents: [
          {
            documentId: crypto.randomUUID(),
            documentName: INVOICE_DEFAULTS.DOCUMENT_NAME,
            documentUrl: INVOICE_DEFAULTS.DOCUMENT_URL,
          },
        ],
        invoiceReference: input.invoiceReference,
        invoiceNumber: input.invoiceNumber,
        currency: input.currency,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        description: input.description,
        customFields: [
          {
            key: INVOICE_DEFAULTS.CUSTOM_FIELD_KEY,
            value: INVOICE_DEFAULTS.CUSTOM_FIELD_VALUE,
          },
          {
            key: INVOICE_DEFAULTS.SOURCE_CUSTOM_FIELD_KEY,
            value: INVOICE_DEFAULTS.SOURCE_CUSTOM_FIELD_VALUE,
          },
        ],
        extensions: [
          {
            addDeduct: INVOICE_EXTENSION.ADD,
            value: input.taxPercentage,
            type: INVOICE_EXTENSION.PERCENTAGE,
            name: INVOICE_EXTENSION.TAX_NAME,
          },
          {
            addDeduct: INVOICE_EXTENSION.DEDUCT,
            value: input.discountAmount,
            type: INVOICE_EXTENSION.FIXED_VALUE,
            name: INVOICE_EXTENSION.DISCOUNT_NAME,
          },
        ],
        items: [
          {
            itemReference: INVOICE_DEFAULTS.ITEM_REFERENCE,
            description: input.itemDescription,
            quantity: input.itemQuantity,
            rate: input.itemRate,
            itemName: input.itemName,
            itemUOM: input.itemUOM,
            customFields: [
              {
                key: INVOICE_DEFAULTS.ITEM_CUSTOM_FIELD_KEY,
                value: INVOICE_DEFAULTS.ITEM_CUSTOM_FIELD_VALUE,
              },
            ],
            extensions: [],
          },
        ],
      },
    ],
  };
}
