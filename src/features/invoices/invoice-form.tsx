"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calculator,
  CalendarDays,
  Landmark,
  UserRound,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LANGUAGE } from "@/language/en";
import { ClientApiError } from "@/lib/api-client";
import { formatCurrency } from "@/lib/formatters";
import {
  calculateInvoiceSubtotal,
  calculateInvoiceTotal,
  createDefaultInvoiceFormValues,
} from "@/lib/invoice-utils";
import {
  createInvoiceSchema,
  type CreateInvoiceInput,
} from "@/lib/validations/invoice";

interface InvoiceFormProps {
  formId: string;
  submitError: Error | null;
  onSubmit: (values: CreateInvoiceInput) => void;
}

export function InvoiceForm({
  formId,
  submitError,
  onSubmit,
}: InvoiceFormProps) {
  const form = useForm<CreateInvoiceInput>({
    resolver: zodResolver(createInvoiceSchema),
    defaultValues: createDefaultInvoiceFormValues(),
    mode: "onBlur",
  });

  const [quantity, rate, taxPercentage, discountAmount, currency] = useWatch({
    control: form.control,
    name: [
      "itemQuantity",
      "itemRate",
      "taxPercentage",
      "discountAmount",
      "currency",
    ],
  });

  const subtotal = calculateInvoiceSubtotal(quantity, rate);
  const total = calculateInvoiceTotal(
    quantity,
    rate,
    taxPercentage,
    discountAmount
  );
  const errorMessage =
    submitError instanceof ClientApiError
      ? submitError.message
      : submitError
        ? LANGUAGE.invoices.form.fallbackError
        : "";

  return (
    <form
      id={formId}
      className="rounded-lg border bg-background shadow-sm"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      {errorMessage ? (
        <div className="m-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-5 p-4">
        <FormSection
          icon={<CalendarDays className="size-4" aria-hidden="true" />}
          title={LANGUAGE.invoices.form.sections.invoice}
        >
          <Field
            label={LANGUAGE.invoices.form.fields.invoiceNumber}
            error={form.formState.errors.invoiceNumber?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.invoiceNumber)}
              {...form.register("invoiceNumber")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.invoiceReference}
            error={form.formState.errors.invoiceReference?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.invoiceReference)}
              {...form.register("invoiceReference")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.currency}
            error={form.formState.errors.currency?.message}
          >
            <Controller
              control={form.control}
              name="currency"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGE.invoices.form.currencyOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.invoiceDate}
            error={form.formState.errors.invoiceDate?.message}
          >
            <Input
              type="date"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.invoiceDate)}
              {...form.register("invoiceDate")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.dueDate}
            error={form.formState.errors.dueDate?.message}
          >
            <Input
              type="date"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.dueDate)}
              {...form.register("dueDate")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.description}
            className="sm:col-span-2 xl:col-span-3"
            error={form.formState.errors.description?.message}
          >
            <Textarea
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
          </Field>
        </FormSection>

        <FormSection
          icon={<UserRound className="size-4" aria-hidden="true" />}
          title={LANGUAGE.invoices.form.sections.customer}
        >
          <Field
            label={LANGUAGE.invoices.form.fields.customerFirstName}
            error={form.formState.errors.customerFirstName?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.customerFirstName)}
              {...form.register("customerFirstName")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.customerLastName}
            error={form.formState.errors.customerLastName?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.customerLastName)}
              {...form.register("customerLastName")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.customerEmail}
            error={form.formState.errors.customerEmail?.message}
          >
            <Input
              type="email"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.customerEmail)}
              {...form.register("customerEmail")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.customerMobileNumber}
            error={form.formState.errors.customerMobileNumber?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.customerMobileNumber)}
              {...form.register("customerMobileNumber")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.premise}
            error={form.formState.errors.premise?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.premise)}
              {...form.register("premise")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.city}
            error={form.formState.errors.city?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.city)}
              {...form.register("city")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.county}
            error={form.formState.errors.county?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.county)}
              {...form.register("county")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.postcode}
            error={form.formState.errors.postcode?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.postcode)}
              {...form.register("postcode")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.countryCode}
            error={form.formState.errors.countryCode?.message}
          >
            <Input
              className="rounded-lg uppercase"
              maxLength={2}
              aria-invalid={Boolean(form.formState.errors.countryCode)}
              {...form.register("countryCode")}
            />
          </Field>
        </FormSection>

        <FormSection
          icon={<Landmark className="size-4" aria-hidden="true" />}
          title={LANGUAGE.invoices.form.sections.bankAccount}
        >
          <Field
            label={LANGUAGE.invoices.form.fields.bankAccountName}
            error={form.formState.errors.bankAccountName?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.bankAccountName)}
              {...form.register("bankAccountName")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.bankAccountNumber}
            error={form.formState.errors.bankAccountNumber?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.bankAccountNumber)}
              {...form.register("bankAccountNumber")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.bankSortCode}
            error={form.formState.errors.bankSortCode?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.bankSortCode)}
              {...form.register("bankSortCode")}
            />
          </Field>
        </FormSection>

        <FormSection
          icon={<Calculator className="size-4" aria-hidden="true" />}
          title={LANGUAGE.invoices.form.sections.lineItem}
        >
          <Field
            label={LANGUAGE.invoices.form.fields.itemName}
            error={form.formState.errors.itemName?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.itemName)}
              {...form.register("itemName")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.itemUOM}
            error={form.formState.errors.itemUOM?.message}
          >
            <Input
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.itemUOM)}
              {...form.register("itemUOM")}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.itemQuantity}
            error={form.formState.errors.itemQuantity?.message}
          >
            <Input
              type="number"
              step="1"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.itemQuantity)}
              {...form.register("itemQuantity", { valueAsNumber: true })}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.itemRate}
            error={form.formState.errors.itemRate?.message}
          >
            <Input
              type="number"
              step="0.01"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.itemRate)}
              {...form.register("itemRate", { valueAsNumber: true })}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.taxPercentage}
            error={form.formState.errors.taxPercentage?.message}
          >
            <Input
              type="number"
              step="0.01"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.taxPercentage)}
              {...form.register("taxPercentage", { valueAsNumber: true })}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.discountAmount}
            error={form.formState.errors.discountAmount?.message}
          >
            <Input
              type="number"
              step="0.01"
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.discountAmount)}
              {...form.register("discountAmount", { valueAsNumber: true })}
            />
          </Field>
          <Field
            label={LANGUAGE.invoices.form.fields.itemDescription}
            className="sm:col-span-2 xl:col-span-3"
            error={form.formState.errors.itemDescription?.message}
          >
            <Textarea
              className="rounded-lg"
              aria-invalid={Boolean(form.formState.errors.itemDescription)}
              {...form.register("itemDescription")}
            />
          </Field>
        </FormSection>

        <div className="grid gap-3 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
          <SummaryLine
            label={LANGUAGE.invoices.form.summary.subtotal}
            value={formatCurrency(subtotal, currency)}
          />
          <SummaryLine
            label={LANGUAGE.invoices.form.summary.estimatedTotal}
            value={formatCurrency(total, currency)}
          />
        </div>
      </div>
    </form>
  );
}

function FormSection({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          {icon}
        </span>
        <h3 className="text-sm font-semibold tracking-normal">{title}</h3>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <div className="space-y-1.5">
        <Label>{label}</Label>
        {children}
      </div>
      {error ? <p className="mt-1 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tracking-normal">{value}</p>
    </div>
  );
}
