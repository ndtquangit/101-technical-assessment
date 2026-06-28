// @vitest-environment jsdom

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CURRENCY, INVOICE_ADDRESS } from "@/config/constants";
import { InvoiceForm } from "@/features/invoices/invoice-form";
import { LANGUAGE } from "@/language/en";
import { ClientApiError } from "@/lib/api-client";
import { createDefaultInvoiceFormValues } from "@/lib/invoice-utils";
import { renderWithQueryClient } from "@/test/render";
import type { CreateInvoiceInput } from "@/lib/validations/invoice";

const TEST_FORM_ID = "test-invoice-form";
const SUBMIT_LABEL = "submit-test";

const VALID_VALUES: CreateInvoiceInput = {
  ...createDefaultInvoiceFormValues(new Date("2026-06-27T00:00:00Z")),
  customerFirstName: "Nguyen",
  customerLastName: "Dung",
  customerEmail: "nguyen.dung@example.com",
  customerMobileNumber: "+6597594971",
  premise: "CT11",
  city: "Hanoi",
  county: "Hoangmai",
  postcode: "100000",
  countryCode: INVOICE_ADDRESS.DEFAULT_COUNTRY_CODE,
  itemName: "Honda RC150",
  itemDescription: "Honda Motor item",
};

interface RenderOptions {
  submitError?: Error | null;
  onSubmit?: (values: CreateInvoiceInput) => void;
}

function renderForm({ submitError = null, onSubmit = () => {} }: RenderOptions = {}) {
  return renderWithQueryClient(
    <>
      <InvoiceForm
        formId={TEST_FORM_ID}
        submitError={submitError}
        onSubmit={onSubmit}
      />
      <button type="submit" form={TEST_FORM_ID}>
        {SUBMIT_LABEL}
      </button>
    </>
  );
}

function clickSubmit(): void {
  fireEvent.click(screen.getByRole("button", { name: SUBMIT_LABEL }));
}

function fillRequiredFields(values: CreateInvoiceInput): void {
  setInput(LANGUAGE.invoices.form.fields.customerFirstName, values.customerFirstName);
  setInput(LANGUAGE.invoices.form.fields.customerLastName, values.customerLastName);
  setInput(LANGUAGE.invoices.form.fields.customerEmail, values.customerEmail);
  setInput(LANGUAGE.invoices.form.fields.customerMobileNumber, values.customerMobileNumber);
  setInput(LANGUAGE.invoices.form.fields.premise, values.premise);
  setInput(LANGUAGE.invoices.form.fields.city, values.city);
  setInput(LANGUAGE.invoices.form.fields.county, values.county);
  setInput(LANGUAGE.invoices.form.fields.postcode, values.postcode);
  setInput(LANGUAGE.invoices.form.fields.itemName, values.itemName);
  setInput(LANGUAGE.invoices.form.fields.itemDescription, values.itemDescription);
}

function setInput(label: string, value: string): void {
  fireEvent.input(screen.getByText(label).parentElement!.querySelector("input,textarea")!, {
    target: { value },
  });
}

describe("InvoiceForm", () => {
  it("computes and displays subtotal and estimated total from quantity, rate, tax, and discount", () => {
    renderForm();

    // Defaults: qty=1, rate=1000, tax=10, discount=10 → subtotal 1000, total = 1000 + 100 - 10 = 1090
    expect(screen.getByText(/£1,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/£1,090\.00/)).toBeInTheDocument();
  });

  it("blocks submission and surfaces validation errors when required fields are empty", async () => {
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    clickSubmit();

    await waitFor(() => {
      expect(
        screen.getByText(LANGUAGE.validation.invoice.customerFirstNameRequired)
      ).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits all fields to the onSubmit handler when valid", async () => {
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    fillRequiredFields(VALID_VALUES);

    clickSubmit();

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    const submitted = onSubmit.mock.calls[0][0] as CreateInvoiceInput;
    expect(submitted.customerFirstName).toBe(VALID_VALUES.customerFirstName);
    expect(submitted.customerEmail).toBe(VALID_VALUES.customerEmail);
    expect(submitted.itemName).toBe(VALID_VALUES.itemName);
    expect(submitted.currency).toBe(CURRENCY.GBP);
  });

  it("renders the API error message when the parent passes a ClientApiError", () => {
    const submitError = new ClientApiError(
      "Invoice number already exists",
      400,
      "VALIDATION_ERROR",
      []
    );

    renderForm({ submitError });

    expect(
      screen.getByText("Invoice number already exists")
    ).toBeInTheDocument();
  });
});
