import { describe, expect, it } from "vitest";

import {
  INVOICE_ORDERING,
  INVOICE_SORT_BY,
  INVOICE_STATUS_FILTER,
} from "@/config/constants";
import {
  calculateInvoiceSubtotal,
  calculateInvoiceTotal,
  createDefaultInvoiceFormValues,
  createDefaultInvoiceQuery,
  createInvoiceIdentity,
  createPaging,
  hasActiveInvoiceFilters,
  hasNonDefaultInvoiceSort,
} from "@/lib/invoice-utils";

const FIXED_DATE = new Date("2026-06-27T00:00:00.000Z");

describe("invoice utils", () => {
  it("creates stable invoice identity from a timestamp", () => {
    expect(createInvoiceIdentity(FIXED_DATE)).toEqual({
      invoiceNumber: "INV-400000",
      invoiceReference: "#REF-400000",
    });
  });

  it("prepares invoice defaults with a due date after the invoice date", () => {
    const defaults = createDefaultInvoiceFormValues(FIXED_DATE);

    expect(defaults.invoiceDate).toBe("2026-06-27");
    expect(defaults.dueDate).toBe("2026-07-04");
    expect(defaults.itemQuantity).toBe(1);
  });

  it("calculates subtotal and estimated total with tax and discount", () => {
    const quantity = 2;
    const rate = 1_000;
    const taxPercentage = 10;
    const discountAmount = 10;

    expect(calculateInvoiceSubtotal(quantity, rate)).toBe(2_000);
    expect(
      calculateInvoiceTotal(quantity, rate, taxPercentage, discountAmount)
    ).toBe(2_190);
  });

  it("detects active filters on top of the default invoice query", () => {
    const defaults = createDefaultInvoiceQuery();

    expect(hasActiveInvoiceFilters(defaults)).toBe(false);
    expect(hasActiveInvoiceFilters({ ...defaults, keyword: "INV-1" })).toBe(true);
    expect(
      hasActiveInvoiceFilters({
        ...defaults,
        status: INVOICE_STATUS_FILTER.PAID,
      })
    ).toBe(true);
    expect(hasActiveInvoiceFilters({ ...defaults, fromDate: "2026-01-01" })).toBe(
      true
    );
    expect(hasActiveInvoiceFilters({ ...defaults, toDate: "2026-12-31" })).toBe(
      true
    );
  });

  it("detects non-default sort selections", () => {
    const defaults = createDefaultInvoiceQuery();

    expect(hasNonDefaultInvoiceSort(defaults)).toBe(false);
    expect(
      hasNonDefaultInvoiceSort({
        ...defaults,
        sortBy: INVOICE_SORT_BY.DUE_DATE,
      })
    ).toBe(true);
    expect(
      hasNonDefaultInvoiceSort({
        ...defaults,
        ordering: INVOICE_ORDERING.ASCENDING,
      })
    ).toBe(true);
  });

  it("normalizes paging metadata", () => {
    const pageNumber = 2;
    const pageSize = 10;
    const totalRecords = 25;

    expect(createPaging(pageNumber, pageSize, totalRecords)).toEqual({
      pageNumber,
      pageSize,
      totalRecords,
      totalPages: 3,
    });
  });
});
