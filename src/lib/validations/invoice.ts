import { z } from "zod";

import {
  CURRENCY_VALUES,
  INVOICE_ORDERING,
  INVOICE_ORDERING_VALUES,
  INVOICE_PAGE_SIZE_OPTIONS,
  INVOICE_PAGING,
  INVOICE_SORT_BY,
  INVOICE_SORT_BY_VALUES,
  INVOICE_STATUS_FILTER,
  INVOICE_STATUS_FILTER_VALUES,
  VALIDATION_LIMITS,
} from "@/config/constants";
import { isDateRangeValid } from "@/lib/dates";
import { LANGUAGE } from "@/language/en";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SORT_CODE_PATTERN = /^\d{2}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,30}$/;
const TWO_LETTER_COUNTRY_PATTERN = /^[A-Z]{2}$/;

const requiredTrimmedString = (message: string, maxLength: number) =>
  z.string().trim().min(1, message).max(maxLength);

const optionalTrimmedString = (maxLength: number) =>
  z.string().trim().max(maxLength).optional().default("");

const moneySchema = z
  .number()
  .min(VALIDATION_LIMITS.MONEY_MIN)
  .max(VALIDATION_LIMITS.MONEY_MAX);

export const invoiceQuerySchema = z
  .object({
    keyword: optionalTrimmedString(VALIDATION_LIMITS.INVOICE_NUMBER_MAX_LENGTH),
    status: z.enum(INVOICE_STATUS_FILTER_VALUES).default(INVOICE_STATUS_FILTER.ALL),
    sortBy: z.enum(INVOICE_SORT_BY_VALUES).default(INVOICE_SORT_BY.CREATED_DATE),
    ordering: z.enum(INVOICE_ORDERING_VALUES).default(INVOICE_ORDERING.DESCENDING),
    pageNum: z.coerce
      .number()
      .int()
      .min(INVOICE_PAGING.FIRST_PAGE)
      .default(INVOICE_PAGING.FIRST_PAGE),
    pageSize: z.coerce
      .number()
      .int()
      .refine(
        (value) =>
          INVOICE_PAGE_SIZE_OPTIONS.some((pageSize) => pageSize === value),
        LANGUAGE.validation.invoice.unsupportedPageSize
      )
      .default(INVOICE_PAGING.DEFAULT_PAGE_SIZE),
    fromDate: optionalTrimmedString(VALIDATION_LIMITS.ADDRESS_MAX_LENGTH).refine(
      (value) => !value || ISO_DATE_PATTERN.test(value),
      LANGUAGE.validation.invoice.fromDateFormat
    ),
    toDate: optionalTrimmedString(VALIDATION_LIMITS.ADDRESS_MAX_LENGTH).refine(
      (value) => !value || ISO_DATE_PATTERN.test(value),
      LANGUAGE.validation.invoice.toDateFormat
    ),
  })
  .refine((value) => isDateRangeValid(value.fromDate, value.toDate), {
    path: ["toDate"],
    message: LANGUAGE.validation.invoice.toDateAfterFromDate,
  });

export type InvoiceQueryInput = z.infer<typeof invoiceQuerySchema>;

export const createInvoiceSchema = z
  .object({
    invoiceNumber: requiredTrimmedString(
      LANGUAGE.validation.invoice.invoiceNumberRequired,
      VALIDATION_LIMITS.INVOICE_NUMBER_MAX_LENGTH
    ),
    invoiceReference: requiredTrimmedString(
      LANGUAGE.validation.invoice.invoiceReferenceRequired,
      VALIDATION_LIMITS.INVOICE_NUMBER_MAX_LENGTH
    ),
    currency: z.enum(CURRENCY_VALUES),
    invoiceDate: z
      .string()
      .regex(ISO_DATE_PATTERN, LANGUAGE.validation.invoice.invoiceDateFormat),
    dueDate: z.string().regex(ISO_DATE_PATTERN, LANGUAGE.validation.invoice.dueDateFormat),
    description: requiredTrimmedString(
      LANGUAGE.validation.invoice.descriptionRequired,
      VALIDATION_LIMITS.DESCRIPTION_MAX_LENGTH
    ),
    customerFirstName: requiredTrimmedString(
      LANGUAGE.validation.invoice.customerFirstNameRequired,
      VALIDATION_LIMITS.NAME_MAX_LENGTH
    ),
    customerLastName: requiredTrimmedString(
      LANGUAGE.validation.invoice.customerLastNameRequired,
      VALIDATION_LIMITS.NAME_MAX_LENGTH
    ),
    customerEmail: z
      .string()
      .trim()
      .email(LANGUAGE.validation.invoice.validEmail)
      .max(VALIDATION_LIMITS.EMAIL_MAX_LENGTH),
    customerMobileNumber: z
      .string()
      .trim()
      .regex(PHONE_PATTERN, LANGUAGE.validation.invoice.validMobileNumber)
      .max(VALIDATION_LIMITS.PHONE_MAX_LENGTH),
    premise: requiredTrimmedString(
      LANGUAGE.validation.invoice.premiseRequired,
      VALIDATION_LIMITS.ADDRESS_MAX_LENGTH
    ),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .length(VALIDATION_LIMITS.COUNTRY_CODE_LENGTH)
      .regex(TWO_LETTER_COUNTRY_PATTERN, LANGUAGE.validation.invoice.countryCode),
    postcode: requiredTrimmedString(
      LANGUAGE.validation.invoice.postcodeRequired,
      VALIDATION_LIMITS.ADDRESS_MAX_LENGTH
    ),
    county: requiredTrimmedString(
      LANGUAGE.validation.invoice.countyRequired,
      VALIDATION_LIMITS.ADDRESS_MAX_LENGTH
    ),
    city: requiredTrimmedString(
      LANGUAGE.validation.invoice.cityRequired,
      VALIDATION_LIMITS.ADDRESS_MAX_LENGTH
    ),
    bankSortCode: z
      .string()
      .trim()
      .regex(SORT_CODE_PATTERN, LANGUAGE.validation.invoice.sortCode),
    bankAccountNumber: z
      .string()
      .trim()
      .min(VALIDATION_LIMITS.BANK_ACCOUNT_NUMBER_MIN_LENGTH)
      .max(VALIDATION_LIMITS.BANK_ACCOUNT_NUMBER_MAX_LENGTH),
    bankAccountName: requiredTrimmedString(
      LANGUAGE.validation.invoice.bankAccountNameRequired,
      VALIDATION_LIMITS.NAME_MAX_LENGTH
    ),
    itemName: requiredTrimmedString(
      LANGUAGE.validation.invoice.itemNameRequired,
      VALIDATION_LIMITS.NAME_MAX_LENGTH
    ),
    itemDescription: requiredTrimmedString(
      LANGUAGE.validation.invoice.itemDescriptionRequired,
      VALIDATION_LIMITS.DESCRIPTION_MAX_LENGTH
    ),
    itemQuantity: z
      .number()
      .min(VALIDATION_LIMITS.QUANTITY_MIN)
      .max(VALIDATION_LIMITS.QUANTITY_MAX),
    itemRate: moneySchema,
    itemUOM: requiredTrimmedString(
      LANGUAGE.validation.invoice.itemUomRequired,
      VALIDATION_LIMITS.NAME_MAX_LENGTH
    ),
    taxPercentage: z
      .number()
      .min(VALIDATION_LIMITS.PERCENTAGE_MIN)
      .max(VALIDATION_LIMITS.PERCENTAGE_MAX),
    discountAmount: moneySchema,
  })
  .refine((value) => value.invoiceDate <= value.dueDate, {
    path: ["dueDate"],
    message: LANGUAGE.validation.invoice.dueDateAfterInvoiceDate,
  });

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
