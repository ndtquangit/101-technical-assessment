"use client";

import { RotateCcw, Search } from "lucide-react";
import { FormEvent, useState } from "react";

import {
  INVOICE_ORDERING,
  INVOICE_PAGING,
  INVOICE_SORT_BY,
  type InvoiceOrdering,
  type InvoiceSortBy,
} from "@/config/constants";
import { BUTTON_SIZE, BUTTON_TYPE, BUTTON_VARIANT } from "@/config/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGE } from "@/language/en";
import { createDefaultInvoiceQuery } from "@/lib/invoice-utils";
import type { InvoiceQueryState } from "@/types/invoice";

type InvoiceFiltersVariant = "card" | "plain";

type SortValue =
  | "CREATED_DATE_DESC"
  | "CREATED_DATE_ASC"
  | "DUE_DATE_DESC"
  | "DUE_DATE_ASC";

interface InvoiceFiltersProps {
  query: InvoiceQueryState;
  onQueryChange: (query: InvoiceQueryState) => void;
  variant?: InvoiceFiltersVariant;
  showSort?: boolean;
  onApplied?: () => void;
}

const VARIANT_CLASSES: Record<InvoiceFiltersVariant, string> = {
  card: "rounded-lg border bg-background p-4 shadow-sm",
  plain: "p-4",
};

const SORT_OPTIONS: ReadonlyArray<{
  value: SortValue;
  label: string;
  sortBy: InvoiceSortBy;
  ordering: InvoiceOrdering;
}> = [
  {
    value: "CREATED_DATE_DESC",
    label: LANGUAGE.invoices.table.sortOptions.createdDesc,
    sortBy: INVOICE_SORT_BY.CREATED_DATE,
    ordering: INVOICE_ORDERING.DESCENDING,
  },
  {
    value: "CREATED_DATE_ASC",
    label: LANGUAGE.invoices.table.sortOptions.createdAsc,
    sortBy: INVOICE_SORT_BY.CREATED_DATE,
    ordering: INVOICE_ORDERING.ASCENDING,
  },
  {
    value: "DUE_DATE_DESC",
    label: LANGUAGE.invoices.table.sortOptions.dueDesc,
    sortBy: INVOICE_SORT_BY.DUE_DATE,
    ordering: INVOICE_ORDERING.DESCENDING,
  },
  {
    value: "DUE_DATE_ASC",
    label: LANGUAGE.invoices.table.sortOptions.dueAsc,
    sortBy: INVOICE_SORT_BY.DUE_DATE,
    ordering: INVOICE_ORDERING.ASCENDING,
  },
];

export function InvoiceFilters({
  query,
  onQueryChange,
  variant = "card",
  showSort = false,
  onApplied,
}: InvoiceFiltersProps) {
  const [keyword, setKeyword] = useState(query.keyword);

  const sortValue: SortValue =
    `${query.sortBy}_${query.ordering === INVOICE_ORDERING.DESCENDING ? "DESC" : "ASC"}` as SortValue;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onQueryChange({
      ...query,
      keyword,
      pageNum: INVOICE_PAGING.FIRST_PAGE,
    });
    onApplied?.();
  }

  function handleReset() {
    const defaultQuery = createDefaultInvoiceQuery();
    setKeyword(defaultQuery.keyword);
    onQueryChange(defaultQuery);
    onApplied?.();
  }

  function handleSortChange(nextValue: string) {
    const option = SORT_OPTIONS.find((candidate) => candidate.value === nextValue);
    if (!option) {
      return;
    }
    onQueryChange({
      ...query,
      sortBy: option.sortBy,
      ordering: option.ordering,
      pageNum: INVOICE_PAGING.FIRST_PAGE,
    });
  }

  return (
    <form className={VARIANT_CLASSES[variant]} onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-50 flex-1 basis-60 space-y-1.5">
          <Label htmlFor="invoice-keyword">
            {LANGUAGE.invoices.filters.searchLabel}
          </Label>
          <Input
            id="invoice-keyword"
            className="h-9 rounded-lg"
            placeholder={LANGUAGE.invoices.filters.searchPlaceholder}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>

        <SelectField
          className="min-w-37.5 flex-1 basis-40"
          label={LANGUAGE.invoices.filters.statusLabel}
          value={query.status}
          options={LANGUAGE.invoices.filters.statusOptions}
          onValueChange={(status) =>
            onQueryChange({
              ...query,
              status,
              pageNum: INVOICE_PAGING.FIRST_PAGE,
            })
          }
        />

        <div className="min-w-37.5 flex-1 basis-40 space-y-1.5">
          <Label htmlFor="from-date">
            {LANGUAGE.invoices.filters.fromDateLabel}
          </Label>
          <Input
            id="from-date"
            type="date"
            className="h-9 w-full rounded-lg"
            value={query.fromDate}
            onChange={(event) =>
              onQueryChange({
                ...query,
                fromDate: event.target.value,
                pageNum: INVOICE_PAGING.FIRST_PAGE,
              })
            }
          />
        </div>

        <div className="min-w-37.5 flex-1 basis-40 space-y-1.5">
          <Label htmlFor="to-date">
            {LANGUAGE.invoices.filters.toDateLabel}
          </Label>
          <Input
            id="to-date"
            type="date"
            className="h-9 w-full rounded-lg"
            value={query.toDate}
            onChange={(event) =>
              onQueryChange({
                ...query,
                toDate: event.target.value,
                pageNum: INVOICE_PAGING.FIRST_PAGE,
              })
            }
          />
        </div>

        {showSort ? (
          <SelectField
            className="basis-full"
            label={LANGUAGE.invoices.table.sortLabel}
            value={sortValue}
            options={SORT_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            onValueChange={handleSortChange}
          />
        ) : null}

        <div className="ml-auto flex shrink-0 items-end gap-2">
          <Button type={BUTTON_TYPE.SUBMIT} className="h-9 rounded-lg">
            <Search aria-hidden="true" />
            {LANGUAGE.invoices.filters.applyButton}
          </Button>
          <Button
            type={BUTTON_TYPE.BUTTON}
            variant={BUTTON_VARIANT.OUTLINE}
            size={BUTTON_SIZE.ICON_LG}
            className="rounded-lg"
            aria-label={LANGUAGE.invoices.filters.resetFiltersLabel}
            onClick={handleReset}
          >
            <RotateCcw aria-hidden="true" />
          </Button>
        </div>
      </div>
    </form>
  );
}

interface SelectFieldProps<TValue extends string> {
  label: string;
  value: TValue;
  options: ReadonlyArray<{ value: TValue; label: string }>;
  onValueChange: (value: TValue) => void;
  className?: string;
}

function SelectField<TValue extends string>({
  label,
  value,
  options,
  onValueChange,
  className,
}: SelectFieldProps<TValue>) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label>{label}</Label>
      <Select value={value} onValueChange={(nextValue) => onValueChange(nextValue as TValue)}>
        <SelectTrigger className="h-9 w-full rounded-lg">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
