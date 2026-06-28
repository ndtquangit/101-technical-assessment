export const APP = {
  NAME: "SimpleInvoice",
} as const;

export const INTERNAL_API_ROUTES = {
  LOGIN: "/api/auth/login",
  LOGOUT: "/api/auth/logout",
  SESSION: "/api/auth/session",
  INVOICES: "/api/invoices",
} as const;

export const APP_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  INVOICES: "/invoices",
} as const;

export const UPSTREAM_API_PATHS = {
  TOKEN: "/t/101digital.core/oauth2/token",
  USER_PROFILE: "/membership-service/1.0.0/users/me",
  INVOICES: "/invoice-service/1.0.0/invoices",
} as const;

export const HTTP_HEADERS = {
  AUTHORIZATION: "Authorization",
  CONTENT_TYPE: "Content-Type",
  ORG_TOKEN: "org-token",
  OPERATION_MODE: "Operation-Mode",
} as const;

export const HTTP_STATUS = {
  BAD_REQUEST: 400,
  BAD_GATEWAY: 502,
  CREATED: 201,
  INTERNAL_SERVER_ERROR: 500,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
} as const;

export const CONTENT_TYPES = {
  JSON: "application/json",
  FORM_URLENCODED: "application/x-www-form-urlencoded",
} as const;

export const AUTH_GRANT = {
  PASSWORD: "password",
  REFRESH_TOKEN: "refresh_token",
  SCOPE_OPENID: "openid",
} as const;

export const COOKIE_NAMES = {
  ACCESS_TOKEN: "simple_invoice_access_token",
  ORG_TOKEN: "simple_invoice_org_token",
  REFRESH_TOKEN: "simple_invoice_refresh_token",
  ACCESS_TOKEN_EXPIRES_AT: "simple_invoice_access_token_expires_at",
} as const;

export const COOKIE_POLICY = {
  PATH: "/",
  SAME_SITE: "lax",
  SESSION_MAX_AGE_MINUTES: 55,
  SECONDS_PER_MINUTE: 60,
  ACCESS_TOKEN_REFRESH_SKEW_SECONDS: 30,
} as const;

export const INVOICE_SORT_BY_VALUES = ["CREATED_DATE", "DUE_DATE"] as const;
export type InvoiceSortBy = (typeof INVOICE_SORT_BY_VALUES)[number];

export const INVOICE_SORT_BY = {
  CREATED_DATE: INVOICE_SORT_BY_VALUES[0],
  DUE_DATE: INVOICE_SORT_BY_VALUES[1],
} as const satisfies Record<string, InvoiceSortBy>;

export const INVOICE_ORDERING_VALUES = ["DESCENDING", "ASCENDING"] as const;
export type InvoiceOrdering = (typeof INVOICE_ORDERING_VALUES)[number];

export const INVOICE_ORDERING = {
  DESCENDING: INVOICE_ORDERING_VALUES[0],
  ASCENDING: INVOICE_ORDERING_VALUES[1],
} as const satisfies Record<string, InvoiceOrdering>;

export const INVOICE_STATUS_FILTER_VALUES = [
  "ALL",
  "Due",
  "Paid",
  "Overdue",
] as const;
export type InvoiceStatusFilter = (typeof INVOICE_STATUS_FILTER_VALUES)[number];

export const INVOICE_STATUS_FILTER = {
  ALL: INVOICE_STATUS_FILTER_VALUES[0],
  DUE: INVOICE_STATUS_FILTER_VALUES[1],
  PAID: INVOICE_STATUS_FILTER_VALUES[2],
  OVERDUE: INVOICE_STATUS_FILTER_VALUES[3],
} as const satisfies Record<string, InvoiceStatusFilter>;

export const INVOICE_PAGE_SIZE_OPTIONS = [5, 10, 20] as const;

export const INVOICE_PAGING = {
  FIRST_PAGE: 1,
  DEFAULT_PAGE_SIZE: INVOICE_PAGE_SIZE_OPTIONS[1],
} as const;

export const CURRENCY_VALUES = ["GBP", "SGD", "USD", "EUR"] as const;
export type CurrencyCode = (typeof CURRENCY_VALUES)[number];

export const CURRENCY = {
  GBP: CURRENCY_VALUES[0],
  SGD: CURRENCY_VALUES[1],
  USD: CURRENCY_VALUES[2],
  EUR: CURRENCY_VALUES[3],
} as const satisfies Record<string, CurrencyCode>;

export const INVOICE_OPERATION_MODE = {
  SYNC: "SYNC",
} as const;

export const INVOICE_EXTENSION = {
  ADD: "ADD",
  DEDUCT: "DEDUCT",
  PERCENTAGE: "PERCENTAGE",
  FIXED_VALUE: "FIXED_VALUE",
  TAX_NAME: "tax",
  DISCOUNT_NAME: "discount",
} as const;

export const INVOICE_ADDRESS = {
  BILLING_TYPE: "BILLING",
  DEFAULT_COUNTRY_CODE: "VN",
} as const;

export const INVOICE_DEFAULTS = {
  BANK_ID: "",
  BANK_SORT_CODE: "09-01-01",
  BANK_ACCOUNT_NUMBER: "12345678",
  BANK_ACCOUNT_NAME: "John Terry",
  DOCUMENT_NAME: "Bill",
  DOCUMENT_URL: "http://url.com/#simple-invoice",
  ITEM_REFERENCE: "itemRef",
  ITEM_UOM: "KG",
  CUSTOM_FIELD_KEY: "invoiceCustomField",
  CUSTOM_FIELD_VALUE: "value",
  ITEM_CUSTOM_FIELD_KEY: "taxiationAndDiscounts_Name",
  ITEM_CUSTOM_FIELD_VALUE: "VAT",
  SOURCE_CUSTOM_FIELD_KEY: "source",
  SOURCE_CUSTOM_FIELD_VALUE: "simple-invoice-nextjs",
  DESCRIPTION: "Invoice created from Web App",
  TAX_PERCENTAGE: 10,
  DISCOUNT_AMOUNT: 10,
  ITEM_RATE: 1_000,
  DUE_IN_DAYS: 7,
} as const;

export const VALIDATION_LIMITS = {
  USERNAME_MAX_LENGTH: 64,
  PASSWORD_MAX_LENGTH: 128,
  NAME_MAX_LENGTH: 80,
  EMAIL_MAX_LENGTH: 160,
  PHONE_MAX_LENGTH: 32,
  ADDRESS_MAX_LENGTH: 120,
  DESCRIPTION_MAX_LENGTH: 500,
  INVOICE_NUMBER_MAX_LENGTH: 64,
  MONEY_MIN: 0,
  MONEY_MAX: 1_000_000,
  QUANTITY_MIN: 1,
  QUANTITY_MAX: 10_000,
  PERCENTAGE_MIN: 0,
  PERCENTAGE_MAX: 100,
  COUNTRY_CODE_LENGTH: 2,
  BANK_ACCOUNT_NUMBER_MIN_LENGTH: 6,
  BANK_ACCOUNT_NUMBER_MAX_LENGTH: 20,
} as const;

export const DATE_FORMAT = {
  ISO_DATE_LENGTH: 10,
} as const;

export const EMPTY_SELECT_VALUE = "ALL" as const;

export const QUERY_KEYS = {
  SESSION: ["session"] as const,
  INVOICES: "invoices",
} as const;
