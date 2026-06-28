"use client";

import { CalendarDays, CircleDollarSign } from "lucide-react";
import type { ReactNode } from "react";

import { formatCurrency, formatDateForDisplay } from "@/lib/formatters";
import { LANGUAGE } from "@/language/en";
import type { InvoiceSummary } from "@/types/invoice";

interface InvoiceDetailsProps {
  invoice: InvoiceSummary;
}

export function InvoiceDetails({ invoice }: InvoiceDetailsProps) {
  return (
    <div className="p-5">
      <div className="flex items-start gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            {LANGUAGE.invoices.details.titleLabel}
          </p>
          <h2 className="text-lg font-semibold tracking-normal">
            {invoice.invoiceNumber}
          </h2>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <DetailRow
          label={LANGUAGE.invoices.details.referenceLabel}
          value={invoice.invoiceReference}
        />
        <DetailRow
          label={LANGUAGE.invoices.details.customerLabel}
          value={invoice.customerName}
        />
        <DetailRow
          label={LANGUAGE.invoices.details.statusLabel}
          value={invoice.status}
        />
        <DetailRow
          label={LANGUAGE.invoices.details.descriptionLabel}
          value={invoice.description}
        />
      </div>

      <div className="mt-5 grid gap-3 border-t pt-5">
        <Metric
          icon={<CalendarDays className="size-4" aria-hidden="true" />}
          label={LANGUAGE.invoices.details.invoiceDateLabel}
          value={formatDateForDisplay(invoice.invoiceDate)}
        />
        <Metric
          icon={<CalendarDays className="size-4" aria-hidden="true" />}
          label={LANGUAGE.invoices.details.dueDateLabel}
          value={formatDateForDisplay(invoice.dueDate)}
        />
        <Metric
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
          label={LANGUAGE.invoices.details.totalLabel}
          value={formatCurrency(invoice.totalAmount, invoice.currency)}
        />
        <Metric
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
          label={LANGUAGE.invoices.details.balanceLabel}
          value={formatCurrency(invoice.balanceAmount, invoice.currency)}
        />
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words text-sm">
        {value || LANGUAGE.common.notSet}
      </p>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
      <span className="flex size-8 items-center justify-center rounded-lg bg-background text-muted-foreground">
        {icon}
      </span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
