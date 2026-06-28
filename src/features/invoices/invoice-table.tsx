"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  Loader2,
  ReceiptText,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  INVOICE_ORDERING,
  INVOICE_PAGE_SIZE_OPTIONS,
  INVOICE_PAGING,
  INVOICE_SORT_BY,
  type InvoiceSortBy,
} from "@/config/constants";
import { BUTTON_SIZE, BUTTON_TYPE, BUTTON_VARIANT } from "@/config/ui";
import { ClientApiError } from "@/lib/api-client";
import { formatCurrency, formatDateForDisplay } from "@/lib/formatters";
import { LANGUAGE } from "@/language/en";
import type {
  InvoiceListResponse,
  InvoiceQueryState,
  InvoiceSummary,
} from "@/types/invoice";

interface InvoiceTableProps {
  data: InvoiceListResponse | null;
  query: InvoiceQueryState;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  onQueryChange: (query: InvoiceQueryState) => void;
  onViewInvoice: (invoice: InvoiceSummary) => void;
  onCreateInvoice: () => void;
  onRefresh: () => void;
}

export function InvoiceTable({
  data,
  query,
  isLoading,
  isFetching,
  error,
  onQueryChange,
  onViewInvoice,
  onCreateInvoice,
  onRefresh,
}: InvoiceTableProps) {
  const invoices = data?.invoices ?? [];
  const paging = data?.paging;
  const pageNumber = paging?.pageNumber ?? query.pageNum;
  const totalPages = paging?.totalPages ?? INVOICE_PAGING.FIRST_PAGE;
  const canGoPrevious = pageNumber > INVOICE_PAGING.FIRST_PAGE;
  const canGoNext = pageNumber < totalPages;
  const recordsLabel = paging
    ? `${paging.totalRecords} ${LANGUAGE.invoices.table.recordsSuffix}`
    : LANGUAGE.invoices.table.loadingRecords;

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-background shadow-sm">
      <div className="hidden flex-col gap-3 border-b p-4 lg:flex lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-normal">
            {LANGUAGE.invoices.table.title}
          </h2>
          <p className="text-sm text-muted-foreground">{recordsLabel}</p>
        </div>

        <div className="flex flex-col gap-3 lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type={BUTTON_TYPE.BUTTON}
              variant={BUTTON_VARIANT.DEFAULT}
              className="rounded-lg"
              onClick={onCreateInvoice}
            >
              <FilePlus2 aria-hidden="true" />
              {LANGUAGE.invoices.dashboard.createTab}
            </Button>
            <Button
              type={BUTTON_TYPE.BUTTON}
              variant={BUTTON_VARIANT.OUTLINE}
              className="rounded-lg"
              onClick={onRefresh}
              disabled={isFetching}
            >
              {isFetching ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw aria-hidden="true" />
              )}
              {LANGUAGE.invoices.dashboard.refreshButton}
            </Button>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {isFetching ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {LANGUAGE.invoices.table.pagePrefix} {pageNumber}{" "}
            {LANGUAGE.invoices.table.pageJoiner} {totalPages}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {error ? (
          <ErrorState error={error} />
        ) : isLoading ? (
          <LoadingState />
        ) : invoices.length ? (
          <>
            <div className="hidden h-full overflow-auto md:block">
              <Table>
                <TableHeader className="sticky top-0 z-30 bg-background">
                  <TableRow>
                    <TableHead>
                      {LANGUAGE.invoices.table.invoiceColumn}
                    </TableHead>
                    <TableHead>
                      {LANGUAGE.invoices.table.customerColumn}
                    </TableHead>
                    <TableHead>
                      {LANGUAGE.invoices.table.statusColumn}
                    </TableHead>
                    <TableHead>
                      <SortableHeader
                        label={LANGUAGE.invoices.table.createdColumn}
                        sortBy={INVOICE_SORT_BY.CREATED_DATE}
                        query={query}
                        onQueryChange={onQueryChange}
                      />
                    </TableHead>
                    <TableHead>
                      <SortableHeader
                        label={LANGUAGE.invoices.table.dueColumn}
                        sortBy={INVOICE_SORT_BY.DUE_DATE}
                        query={query}
                        onQueryChange={onQueryChange}
                      />
                    </TableHead>
                    <TableHead className="text-right">
                      {LANGUAGE.invoices.table.amountColumn}
                    </TableHead>
                    <TableHead className="text-right">
                      {LANGUAGE.invoices.table.balanceColumn}
                    </TableHead>
                    <TableHead className="sticky right-0 z-40 w-16 bg-background text-right shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.08)]">
                      {LANGUAGE.invoices.table.actionsColumn}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        <div className="font-medium">
                          {invoice.invoiceNumber}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {invoice.invoiceReference}
                        </div>
                      </TableCell>
                      <TableCell>{invoice.customerName}</TableCell>
                      <TableCell>
                        <StatusBadge invoice={invoice} />
                      </TableCell>
                      <TableCell>
                        {formatDateForDisplay(invoice.createdAt)}
                      </TableCell>
                      <TableCell>
                        {formatDateForDisplay(invoice.dueDate)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(invoice.totalAmount, invoice.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(
                          invoice.balanceAmount,
                          invoice.currency
                        )}
                      </TableCell>
                      <TableCell className="sticky right-0 z-20 bg-background text-right shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.08)]">
                        <Button
                          type={BUTTON_TYPE.BUTTON}
                          variant={BUTTON_VARIANT.OUTLINE}
                          size={BUTTON_SIZE.ICON_SM}
                          className="rounded-lg"
                          aria-label={`${LANGUAGE.invoices.table.viewInvoiceLabel} ${invoice.invoiceNumber}`}
                          onClick={() => onViewInvoice(invoice)}
                        >
                          <Eye aria-hidden="true" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="grid h-full content-start gap-3 overflow-y-auto p-4 md:hidden">
              {invoices.map((invoice) => (
                <div key={invoice.id} className="rounded-lg border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">
                        {invoice.invoiceNumber}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {invoice.customerName}
                      </div>
                    </div>
                    <StatusBadge invoice={invoice} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span>{formatDateForDisplay(invoice.dueDate)}</span>
                    <span className="font-medium">
                      {formatCurrency(invoice.totalAmount, invoice.currency)}
                    </span>
                  </div>
                  <Button
                    type={BUTTON_TYPE.BUTTON}
                    variant={BUTTON_VARIANT.OUTLINE}
                    className="mt-3 w-full rounded-lg"
                    onClick={() => onViewInvoice(invoice)}
                  >
                    <Eye aria-hidden="true" />
                    {LANGUAGE.invoices.table.viewInvoiceLabel}
                  </Button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyState />
        )}
      </div>

      <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>{LANGUAGE.invoices.table.rowsLabel}</span>
            <Select
              value={String(query.pageSize)}
              onValueChange={(value) =>
                onQueryChange({
                  ...query,
                  pageNum: INVOICE_PAGING.FIRST_PAGE,
                  pageSize: Number(value),
                })
              }
            >
              <SelectTrigger className="h-8 w-24 rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVOICE_PAGE_SIZE_OPTIONS.map((pageSize) => (
                  <SelectItem key={pageSize} value={String(pageSize)}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <span className="lg:hidden">{recordsLabel}</span>
          <span className="flex items-center gap-1 lg:hidden">
            {isFetching ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            {LANGUAGE.invoices.table.pagePrefix} {pageNumber}{" "}
            {LANGUAGE.invoices.table.pageJoiner} {totalPages}
          </span>
        </div>

        <div className="flex items-center gap-2 lg:justify-end">
          <Button
            type={BUTTON_TYPE.BUTTON}
            variant={BUTTON_VARIANT.OUTLINE}
            className="rounded-lg"
            disabled={!canGoPrevious}
            onClick={() =>
              onQueryChange({
                ...query,
                pageNum: Math.max(INVOICE_PAGING.FIRST_PAGE, pageNumber - 1),
              })
            }
          >
            <ChevronLeft aria-hidden="true" />
            {LANGUAGE.invoices.table.previousButton}
          </Button>
          <Button
            type={BUTTON_TYPE.BUTTON}
            variant={BUTTON_VARIANT.OUTLINE}
            className="rounded-lg"
            disabled={!canGoNext}
            onClick={() =>
              onQueryChange({
                ...query,
                pageNum: pageNumber + 1,
              })
            }
          >
            {LANGUAGE.invoices.table.nextButton}
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}

function SortableHeader({
  label,
  sortBy,
  query,
  onQueryChange,
}: {
  label: string;
  sortBy: InvoiceSortBy;
  query: InvoiceQueryState;
  onQueryChange: (query: InvoiceQueryState) => void;
}) {
  const active = query.sortBy === sortBy;
  const nextOrdering =
    active && query.ordering === INVOICE_ORDERING.DESCENDING
      ? INVOICE_ORDERING.ASCENDING
      : INVOICE_ORDERING.DESCENDING;
  const sortLabel = active
    ? query.ordering === INVOICE_ORDERING.DESCENDING
      ? LANGUAGE.invoices.table.sortedDescendingLabel
      : LANGUAGE.invoices.table.sortedAscendingLabel
    : LANGUAGE.invoices.table.sortDescendingLabel;

  return (
    <button
      type={BUTTON_TYPE.BUTTON}
      className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-left font-medium transition-colors hover:bg-muted"
      aria-label={`${label}: ${sortLabel}`}
      onClick={() =>
        onQueryChange({
          ...query,
          sortBy,
          ordering: nextOrdering,
          pageNum: INVOICE_PAGING.FIRST_PAGE,
        })
      }
    >
      {label}
      {active ? (
        query.ordering === INVOICE_ORDERING.DESCENDING ? (
          <ArrowDown className="size-3.5" aria-hidden="true" />
        ) : (
          <ArrowUp className="size-3.5" aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
      )}
    </button>
  );
}

function StatusBadge({ invoice }: { invoice: InvoiceSummary }) {
  const toneClasses: Record<InvoiceSummary["statusTone"], string> = {
    neutral: "bg-muted text-muted-foreground",
    success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    warning: "bg-amber-50 text-amber-700 ring-amber-200",
    danger: "bg-rose-50 text-rose-700 ring-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${toneClasses[invoice.statusTone]}`}
    >
      {invoice.status}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="flex h-full min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      {LANGUAGE.invoices.table.loadingInvoices}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full min-h-64 flex-col items-center justify-center gap-3 px-4 text-center text-sm text-muted-foreground">
      <ReceiptText className="size-8" aria-hidden="true" />
      <p>{LANGUAGE.invoices.table.emptyState}</p>
    </div>
  );
}

function ErrorState({ error }: { error: Error }) {
  const message =
    error instanceof ClientApiError
      ? error.message
      : LANGUAGE.invoices.table.fallbackError;

  return (
    <div className="m-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </div>
  );
}
