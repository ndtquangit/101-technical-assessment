import {
  CURRENCY,
  INVOICE_ADDRESS,
  INVOICE_DEFAULTS,
  INVOICE_ORDERING,
  INVOICE_PAGING,
  INVOICE_SORT_BY,
  INVOICE_STATUS_FILTER,
  type CurrencyCode,
} from "@/config/constants";
import { addCalendarDays, toDateInputValue } from "@/lib/dates";
import type { InvoicePaging, InvoiceQueryState } from "@/types/invoice";
import type { CreateInvoiceInput } from "@/lib/validations/invoice";

const IDENTITY_SUFFIX_LENGTH = 6;
const EMPTY_TOTAL_RECORDS = 0;
const MIN_TOTAL_PAGES = 1;
const PERCENTAGE_DIVISOR = 100;

export function createDefaultInvoiceQuery(): InvoiceQueryState {
  return {
    keyword: "",
    status: INVOICE_STATUS_FILTER.ALL,
    sortBy: INVOICE_SORT_BY.CREATED_DATE,
    ordering: INVOICE_ORDERING.DESCENDING,
    pageNum: INVOICE_PAGING.FIRST_PAGE,
    pageSize: INVOICE_PAGING.DEFAULT_PAGE_SIZE,
    fromDate: "",
    toDate: "",
  };
}

export function createInvoiceIdentity(date: Date = new Date()): {
  invoiceNumber: string;
  invoiceReference: string;
} {
  const suffix = String(date.getTime()).slice(-IDENTITY_SUFFIX_LENGTH);

  return {
    invoiceNumber: `INV-${suffix}`,
    invoiceReference: `#REF-${suffix}`,
  };
}

export function createDefaultInvoiceFormValues(
  date: Date = new Date()
): CreateInvoiceInput {
  const identity = createInvoiceIdentity(date);

  return {
    invoiceNumber: identity.invoiceNumber,
    invoiceReference: identity.invoiceReference,
    currency: CURRENCY.GBP,
    invoiceDate: toDateInputValue(date),
    dueDate: toDateInputValue(addCalendarDays(date, INVOICE_DEFAULTS.DUE_IN_DAYS)),
    description: INVOICE_DEFAULTS.DESCRIPTION,
    customerFirstName: "",
    customerLastName: "",
    customerEmail: "",
    customerMobileNumber: "",
    premise: "",
    countryCode: INVOICE_ADDRESS.DEFAULT_COUNTRY_CODE,
    postcode: "",
    county: "",
    city: "",
    bankSortCode: INVOICE_DEFAULTS.BANK_SORT_CODE,
    bankAccountNumber: INVOICE_DEFAULTS.BANK_ACCOUNT_NUMBER,
    bankAccountName: INVOICE_DEFAULTS.BANK_ACCOUNT_NAME,
    itemName: "",
    itemDescription: "",
    itemQuantity: INVOICE_PAGING.FIRST_PAGE,
    itemRate: INVOICE_DEFAULTS.ITEM_RATE,
    itemUOM: INVOICE_DEFAULTS.ITEM_UOM,
    taxPercentage: INVOICE_DEFAULTS.TAX_PERCENTAGE,
    discountAmount: INVOICE_DEFAULTS.DISCOUNT_AMOUNT,
  };
}

export function calculateInvoiceSubtotal(quantity: number, rate: number): number {
  return quantity * rate;
}

export function calculateInvoiceTotal(
  quantity: number,
  rate: number,
  taxPercentage: number,
  discountAmount: number
): number {
  const subtotal = calculateInvoiceSubtotal(quantity, rate);
  const taxAmount = subtotal * (taxPercentage / PERCENTAGE_DIVISOR);

  return Math.max(subtotal + taxAmount - discountAmount, EMPTY_TOTAL_RECORDS);
}

export function createPaging(
  pageNumber: number,
  pageSize: number,
  totalRecords: number
): InvoicePaging {
  const totalPages = Math.max(
    MIN_TOTAL_PAGES,
    Math.ceil(totalRecords / pageSize)
  );

  return {
    pageNumber,
    pageSize,
    totalRecords,
    totalPages,
  };
}

export function isKnownCurrency(value: string): value is CurrencyCode {
  return Object.values(CURRENCY).includes(value as CurrencyCode);
}

export function hasActiveInvoiceFilters(query: InvoiceQueryState): boolean {
  return (
    query.keyword.trim() !== "" ||
    query.status !== INVOICE_STATUS_FILTER.ALL ||
    query.fromDate !== "" ||
    query.toDate !== ""
  );
}

export function hasNonDefaultInvoiceSort(query: InvoiceQueryState): boolean {
  return (
    query.sortBy !== INVOICE_SORT_BY.CREATED_DATE ||
    query.ordering !== INVOICE_ORDERING.DESCENDING
  );
}
