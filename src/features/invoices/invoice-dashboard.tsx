"use client";

import {
  FilePlus2,
  Filter,
  Loader2,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { APP } from "@/config/constants";
import { BUTTON_SIZE, BUTTON_TYPE, BUTTON_VARIANT } from "@/config/ui";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Modal } from "@/components/ui/modal";
import {
  useCreateInvoiceMutation,
  useInvoicesQuery,
} from "@/features/invoices/hooks/use-invoice-queries";
import { LANGUAGE } from "@/language/en";
import {
  createDefaultInvoiceQuery,
  hasActiveInvoiceFilters,
  hasNonDefaultInvoiceSort,
} from "@/lib/invoice-utils";
import type { SessionResponse } from "@/types/auth";
import type {
  CreateInvoiceResponse,
  InvoiceQueryState,
  InvoiceSummary,
} from "@/types/invoice";
import { InvoiceFilters } from "@/features/invoices/invoice-filters";
import { InvoiceTable } from "@/features/invoices/invoice-table";
import { InvoiceDetails } from "@/features/invoices/invoice-details";
import { InvoiceForm } from "@/features/invoices/invoice-form";

const CREATE_INVOICE_FORM_ID = "create-invoice-form";

interface InvoiceDashboardProps {
  session: SessionResponse | null;
  sessionLoading: boolean;
  onLogout: () => void;
  logoutLoading: boolean;
}

export function InvoiceDashboard({
  session,
  sessionLoading,
  onLogout,
  logoutLoading,
}: InvoiceDashboardProps) {
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [query, setQuery] = useState<InvoiceQueryState>(() =>
    createDefaultInvoiceQuery()
  );
  const [viewedInvoice, setViewedInvoice] = useState<InvoiceSummary | null>(
    null
  );
  const [confirmation, setConfirmation] = useState<CreateInvoiceResponse | null>(
    null
  );

  const invoicesQuery = useInvoicesQuery(query);
  const createMutation = useCreateInvoiceMutation({
    onCreated: (response) => {
      setConfirmation(response);
      setCreateDrawerOpen(false);
    },
  });

  const userLabel = useMemo(() => {
    if (sessionLoading) {
      return LANGUAGE.common.loadingSession;
    }

    return session?.user?.displayName ?? LANGUAGE.common.signedIn;
  }, [session, sessionLoading]);

  const sidebarBrand = (
    <div className="flex items-center gap-3 border-b px-4 py-4">
      <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ReceiptText className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold tracking-normal">
          {APP.NAME}
        </h1>
        <p className="truncate text-xs text-muted-foreground">
          {LANGUAGE.invoices.dashboard.workspaceLabel}
        </p>
      </div>
    </div>
  );

  const sidebarNav = (
    <nav
      aria-label={LANGUAGE.invoices.dashboard.sidebarLabel}
      className="flex flex-1 flex-col gap-2 px-3 py-3"
    >
      <Button
        type={BUTTON_TYPE.BUTTON}
        variant={BUTTON_VARIANT.DEFAULT}
        className="h-10 justify-start rounded-lg"
        onClick={() => setNavDrawerOpen(false)}
      >
        <ReceiptText aria-hidden="true" />
        {LANGUAGE.invoices.dashboard.invoicesTab}
      </Button>
    </nav>
  );

  const sidebarAccount = (
    <div className="border-t p-4">
      <p className="truncate text-sm font-medium">{userLabel}</p>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {session?.user?.organisationName ?? APP.NAME}
      </p>
      <Button
        type={BUTTON_TYPE.BUTTON}
        variant={BUTTON_VARIANT.GHOST}
        className="mt-3 w-full justify-start rounded-lg"
        onClick={onLogout}
        disabled={logoutLoading}
      >
        {logoutLoading ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        {LANGUAGE.invoices.dashboard.signOutButton}
      </Button>
    </div>
  );

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-(--surface-app) text-foreground lg:flex-row">
      <aside className="hidden shrink-0 bg-background lg:flex lg:h-screen lg:w-64 lg:flex-col lg:border-r">
        {sidebarBrand}
        {sidebarNav}
        {sidebarAccount}
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-2 border-b bg-background px-4 py-3 lg:hidden">
          <Button
            type={BUTTON_TYPE.BUTTON}
            variant={BUTTON_VARIANT.GHOST}
            size={BUTTON_SIZE.ICON}
            className="rounded-lg"
            aria-label={LANGUAGE.invoices.dashboard.openNavLabel}
            onClick={() => setNavDrawerOpen(true)}
          >
            <Menu aria-hidden="true" />
          </Button>
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ReceiptText className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate text-base font-semibold tracking-normal">
            {APP.NAME}
          </span>
        </header>

        <header className="shrink-0 border-b bg-background/95">
          <div className="flex flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8 lg:py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-semibold tracking-normal">
                  {LANGUAGE.invoices.dashboard.pageTitle}
                </h2>
                <p className="hidden max-w-3xl text-sm text-muted-foreground sm:block">
                  {LANGUAGE.invoices.dashboard.pageDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:hidden">
                <Button
                  type={BUTTON_TYPE.BUTTON}
                  variant={BUTTON_VARIANT.OUTLINE}
                  className="relative rounded-lg"
                  onClick={() => setFilterDrawerOpen(true)}
                >
                  <Filter aria-hidden="true" />
                  {LANGUAGE.invoices.dashboard.filtersButton}
                  {hasActiveInvoiceFilters(query) ||
                  hasNonDefaultInvoiceSort(query) ? (
                    <span
                      role="status"
                      aria-label={LANGUAGE.invoices.dashboard.activeFiltersLabel}
                      className="absolute -right-1 -top-1 size-2.5 rounded-full bg-destructive ring-2 ring-background"
                    />
                  ) : null}
                </Button>
                <Button
                  type={BUTTON_TYPE.BUTTON}
                  variant={BUTTON_VARIANT.DEFAULT}
                  className="rounded-lg"
                  onClick={() => setCreateDrawerOpen(true)}
                >
                  <FilePlus2 aria-hidden="true" />
                  {LANGUAGE.invoices.dashboard.createTab}
                </Button>
                <Button
                  type={BUTTON_TYPE.BUTTON}
                  variant={BUTTON_VARIANT.OUTLINE}
                  className="rounded-lg"
                  onClick={() => invoicesQuery.refetch()}
                  disabled={invoicesQuery.isFetching}
                >
                  {invoicesQuery.isFetching ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw aria-hidden="true" />
                  )}
                  {LANGUAGE.invoices.dashboard.refreshButton}
                </Button>
              </div>
            </div>

            {confirmation ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                {confirmation.message} {confirmation.invoiceNumber}
              </div>
            ) : null}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden px-3 py-3 sm:px-6 sm:py-5 lg:px-8">
          <section className="flex h-full min-w-0 flex-col gap-4 sm:gap-5">
            <div className="hidden lg:block">
              <InvoiceFilters query={query} onQueryChange={setQuery} />
            </div>
            <InvoiceTable
              data={invoicesQuery.data ?? null}
              query={query}
              isLoading={invoicesQuery.isLoading}
              isFetching={invoicesQuery.isFetching}
              error={invoicesQuery.error}
              onQueryChange={setQuery}
              onViewInvoice={setViewedInvoice}
              onCreateInvoice={() => setCreateDrawerOpen(true)}
              onRefresh={() => invoicesQuery.refetch()}
            />
          </section>
        </div>
      </div>

      <Drawer
        open={navDrawerOpen}
        side="left"
        title={APP.NAME}
        description={LANGUAGE.invoices.dashboard.workspaceLabel}
        closeLabel={LANGUAGE.invoices.dashboard.closeNavLabel}
        onClose={() => setNavDrawerOpen(false)}
      >
        <SidebarPanel nav={sidebarNav} account={sidebarAccount} />
      </Drawer>

      <Modal
        open={filterDrawerOpen}
        title={LANGUAGE.invoices.dashboard.filterDrawerTitle}
        description={LANGUAGE.invoices.dashboard.filterDrawerDescription}
        closeLabel={LANGUAGE.invoices.dashboard.closeFiltersLabel}
        onClose={() => setFilterDrawerOpen(false)}
      >
        <InvoiceFilters
          variant="plain"
          showSort
          query={query}
          onQueryChange={setQuery}
          onApplied={() => setFilterDrawerOpen(false)}
        />
      </Modal>

      <Drawer
        open={createDrawerOpen}
        wide
        title={LANGUAGE.invoices.form.title}
        description={LANGUAGE.invoices.form.subtitle}
        closeLabel={LANGUAGE.invoices.dashboard.closeDrawerLabel}
        onClose={() => setCreateDrawerOpen(false)}
        headerActions={
          <div className="flex flex-col shrink-0 flex-wrap items-end gap-2">
            <Button
              type={BUTTON_TYPE.BUTTON}
              variant={BUTTON_VARIANT.OUTLINE}
              className="rounded-lg"
              onClick={() => setCreateDrawerOpen(false)}
            >
              <X aria-hidden="true" />
              {LANGUAGE.invoices.form.cancelButton}
            </Button>
            <Button
              type={BUTTON_TYPE.SUBMIT}
              form={CREATE_INVOICE_FORM_ID}
              className="rounded-lg"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {LANGUAGE.invoices.form.submitButton}
            </Button>
          </div>
        }
      >
        <InvoiceForm
          formId={CREATE_INVOICE_FORM_ID}
          submitError={createMutation.error}
          onSubmit={(values) => createMutation.mutate(values)}
        />
      </Drawer>

      <Drawer
        open={Boolean(viewedInvoice)}
        title={
          viewedInvoice
            ? `${LANGUAGE.invoices.details.titleLabel} ${viewedInvoice.invoiceNumber}`
            : LANGUAGE.invoices.details.titleLabel
        }
        description={LANGUAGE.invoices.details.drawerDescription}
        closeLabel={LANGUAGE.invoices.details.closeLabel}
        onClose={() => setViewedInvoice(null)}
      >
        {viewedInvoice ? <InvoiceDetails invoice={viewedInvoice} /> : null}
      </Drawer>
    </main>
  );
}

function SidebarPanel({
  nav,
  account,
}: {
  nav: ReactNode;
  account: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">{nav}</div>
      {account}
    </div>
  );
}
