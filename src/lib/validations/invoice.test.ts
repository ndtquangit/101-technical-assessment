import { describe, expect, it } from "vitest";

import {
  INVOICE_ORDERING,
  INVOICE_SORT_BY,
  INVOICE_STATUS_FILTER,
} from "@/config/constants";
import { createDefaultInvoiceFormValues } from "@/lib/invoice-utils";
import {
  createInvoiceSchema,
  invoiceQuerySchema,
} from "@/lib/validations/invoice";

const VALID_INVOICE_VALUES = {
  ...createDefaultInvoiceFormValues(new Date("2026-06-27T00:00:00.000Z")),
  customerFirstName: "Nguyen",
  customerLastName: "Dung",
  customerEmail: "nguyen.dung@example.com",
  customerMobileNumber: "+6597594971",
  premise: "CT11",
  postcode: "1000",
  county: "Hoang Mai",
  city: "Hanoi",
  itemName: "Software Consultancy",
  itemDescription: "Engineering services",
};

describe("invoice validation", () => {
  it("accepts a complete single-line invoice input", () => {
    const parsed = createInvoiceSchema.safeParse(VALID_INVOICE_VALUES);

    expect(parsed.success).toBe(true);
  });

  it("rejects an invoice due before the invoice date", () => {
    const parsed = createInvoiceSchema.safeParse({
      ...VALID_INVOICE_VALUES,
      dueDate: "2026-06-26",
    });

    expect(parsed.success).toBe(false);
  });

  it("parses and normalizes invoice list query params", () => {
    const parsed = invoiceQuerySchema.parse({
      pageNum: "2",
      pageSize: "10",
      sortBy: INVOICE_SORT_BY.DUE_DATE,
      ordering: INVOICE_ORDERING.ASCENDING,
      status: INVOICE_STATUS_FILTER.PAID,
      keyword: "INV",
    });

    expect(parsed).toMatchObject({
      pageNum: 2,
      pageSize: 10,
      sortBy: INVOICE_SORT_BY.DUE_DATE,
      ordering: INVOICE_ORDERING.ASCENDING,
      status: INVOICE_STATUS_FILTER.PAID,
      keyword: "INV",
    });
  });

  it("rejects unsupported page sizes", () => {
    const parsed = invoiceQuerySchema.safeParse({
      pageSize: "999",
    });

    expect(parsed.success).toBe(false);
  });
});
