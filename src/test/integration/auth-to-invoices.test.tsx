// @vitest-environment jsdom

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { APP_ROUTES, INTERNAL_API_ROUTES } from "@/config/constants";
import { LANGUAGE } from "@/language/en";
import { LoginPageClient } from "@/app/login/page-client";
import { InvoicesPageClient } from "@/app/invoices/page-client";
import { renderWithQueryClient } from "@/test/render";
import type { InvoiceListResponse } from "@/types/invoice";
import type { SessionResponse } from "@/types/auth";

const PUSH = vi.fn();
const REPLACE = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: PUSH, replace: REPLACE, prefetch: vi.fn() }),
}));

const SESSION: SessionResponse = {
  authenticated: true,
  user: {
    userId: "user-id",
    username: "94756921275",
    firstName: "Test",
    lastName: "User",
    displayName: "Test User",
    organisationId: "organisation-id",
    organisationName: "Acme Org",
    roleName: "OrganisationOwner",
  },
};

const INVOICE_LIST: InvoiceListResponse = {
  invoices: [
    {
      id: "invoice-1",
      invoiceNumber: "INV-000001",
      invoiceReference: "#REF-000001",
      customerName: "Nguyen Dung",
      description: "Sample invoice",
      currency: "GBP",
      totalAmount: 1090,
      balanceAmount: 1090,
      invoiceDate: "2026-06-20",
      dueDate: "2026-06-27",
      createdAt: "2026-06-20",
      status: "Due",
      statusTone: "warning",
    },
  ],
  paging: {
    pageNumber: 1,
    pageSize: 10,
    totalRecords: 1,
    totalPages: 1,
  },
};

interface FetchCall {
  url: string;
  init: RequestInit | undefined;
}

let fetchCalls: FetchCall[] = [];

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function installFetchRouter() {
  const handler = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    fetchCalls.push({ url, init });

    if (url.startsWith(INTERNAL_API_ROUTES.LOGIN)) {
      return jsonResponse({ user: SESSION.user });
    }
    if (url.startsWith(INTERNAL_API_ROUTES.SESSION)) {
      return jsonResponse(SESSION);
    }
    if (url.startsWith(INTERNAL_API_ROUTES.INVOICES)) {
      if (init?.method === "POST") {
        return jsonResponse(
          {
            invoiceNumber: "INV-000099",
            invoiceReference: "#REF-000099",
            message: LANGUAGE.invoices.createSuccess,
          },
          201
        );
      }
      return jsonResponse(INVOICE_LIST);
    }
    throw new Error(`Unhandled fetch: ${url}`);
  });

  vi.stubGlobal("fetch", handler);
}

describe("Integration: logout flow", () => {
  beforeEach(() => {
    fetchCalls = [];
    PUSH.mockReset();
    REPLACE.mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        fetchCalls.push({ url, init });
        if (url.startsWith(INTERNAL_API_ROUTES.SESSION)) return jsonResponse(SESSION);
        if (url.startsWith(INTERNAL_API_ROUTES.INVOICES)) return jsonResponse(INVOICE_LIST);
        if (url.startsWith(INTERNAL_API_ROUTES.LOGOUT)) return jsonResponse({ success: true });
        throw new Error(`Unhandled fetch: ${url}`);
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("POSTs to the logout endpoint and redirects to /login when Sign out is clicked", async () => {
    renderWithQueryClient(<InvoicesPageClient />);

    await waitFor(() => {
      expect(screen.getAllByText("INV-000001").length).toBeGreaterThan(0);
    });

    fireEvent.click(
      screen.getByRole("button", { name: LANGUAGE.invoices.dashboard.signOutButton })
    );

    await waitFor(() => {
      expect(REPLACE).toHaveBeenCalledWith(APP_ROUTES.LOGIN);
    });

    const logoutCall = fetchCalls.find((c) =>
      c.url.startsWith(INTERNAL_API_ROUTES.LOGOUT)
    );
    expect(logoutCall?.init?.method).toBe("POST");
  });
});

describe("Integration: navigation guards", () => {
  beforeEach(() => {
    fetchCalls = [];
    PUSH.mockReset();
    REPLACE.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("redirects /invoices to /login when the session returns unauthenticated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        fetchCalls.push({ url, init });
        if (url.startsWith(INTERNAL_API_ROUTES.SESSION)) {
          return jsonResponse({ authenticated: false, user: null });
        }
        throw new Error(`Unhandled fetch: ${url}`);
      })
    );

    renderWithQueryClient(<InvoicesPageClient />);

    await waitFor(() => {
      expect(REPLACE).toHaveBeenCalledWith(APP_ROUTES.LOGIN);
    });
  });

  it("redirects /invoices to /login when the session query returns an auth error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        fetchCalls.push({ url, init });
        if (url.startsWith(INTERNAL_API_ROUTES.SESSION)) {
          return new Response(
            JSON.stringify({ code: "UNAUTHORIZED", message: "Session expired", details: [] }),
            { status: 401, headers: { "Content-Type": "application/json" } }
          );
        }
        throw new Error(`Unhandled fetch: ${url}`);
      })
    );

    renderWithQueryClient(<InvoicesPageClient />);

    await waitFor(() => {
      expect(REPLACE).toHaveBeenCalledWith(APP_ROUTES.LOGIN);
    });
  });
});

describe("Integration: login → invoices list → create", () => {
  beforeEach(() => {
    fetchCalls = [];
    PUSH.mockReset();
    REPLACE.mockReset();
    installFetchRouter();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("authenticates via the BFF and redirects to the invoices route", async () => {
    renderWithQueryClient(<LoginPageClient />);

    fireEvent.change(screen.getByLabelText(LANGUAGE.auth.usernameLabel), {
      target: { value: "94756921275" },
    });
    fireEvent.change(screen.getByLabelText(LANGUAGE.auth.passwordLabel), {
      target: { value: "Password@12345" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: LANGUAGE.auth.signInButton })
    );

    await waitFor(() => {
      expect(REPLACE).toHaveBeenCalledWith(APP_ROUTES.INVOICES);
    });

    const loginCall = fetchCalls.find((call) =>
      call.url.startsWith(INTERNAL_API_ROUTES.LOGIN)
    );
    expect(loginCall?.init?.method).toBe("POST");
  });

  it("renders the invoice list on the dashboard with the authenticated user's organisation", async () => {
    renderWithQueryClient(<InvoicesPageClient />);

    await waitFor(() => {
      expect(screen.getAllByText("INV-000001").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText("Nguyen Dung").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Acme Org").length).toBeGreaterThan(0);

    const sessionCall = fetchCalls.find((call) =>
      call.url.startsWith(INTERNAL_API_ROUTES.SESSION)
    );
    const invoicesCall = fetchCalls.find(
      (call) =>
        call.url.startsWith(INTERNAL_API_ROUTES.INVOICES) &&
        (call.init?.method ?? "GET") === "GET"
    );
    expect(sessionCall).toBeDefined();
    expect(invoicesCall).toBeDefined();
  });

  it("submits a new invoice through the BFF when the create drawer form is filled", async () => {
    renderWithQueryClient(<InvoicesPageClient />);

    await waitFor(() => {
      expect(screen.getAllByText("INV-000001").length).toBeGreaterThan(0);
    });

    const createButtons = screen.getAllByRole("button", {
      name: LANGUAGE.invoices.dashboard.createTab,
    });
    fireEvent.click(createButtons[0]);

    const drawer = await screen.findByRole("dialog");
    fillInvoiceDrawer(drawer);

    fireEvent.click(
      within(drawer).getByRole("button", {
        name: LANGUAGE.invoices.form.submitButton,
      })
    );

    await waitFor(() => {
      const createCall = fetchCalls.find(
        (call) =>
          call.url.startsWith(INTERNAL_API_ROUTES.INVOICES) &&
          call.init?.method === "POST"
      );
      expect(createCall).toBeDefined();
    });
  });
});

function fillInvoiceDrawer(drawer: HTMLElement): void {
  const inputs: Array<[string, string]> = [
    [LANGUAGE.invoices.form.fields.customerFirstName, "Nguyen"],
    [LANGUAGE.invoices.form.fields.customerLastName, "Dung"],
    [LANGUAGE.invoices.form.fields.customerEmail, "nguyen@example.com"],
    [LANGUAGE.invoices.form.fields.customerMobileNumber, "+6597594971"],
    [LANGUAGE.invoices.form.fields.premise, "CT11"],
    [LANGUAGE.invoices.form.fields.city, "Hanoi"],
    [LANGUAGE.invoices.form.fields.county, "Hoangmai"],
    [LANGUAGE.invoices.form.fields.postcode, "100000"],
    [LANGUAGE.invoices.form.fields.itemName, "Honda RC150"],
    [LANGUAGE.invoices.form.fields.itemDescription, "Single line invoice item"],
  ];

  for (const [label, value] of inputs) {
    const labelNode = within(drawer).getByText(label);
    const input = labelNode.parentElement?.querySelector(
      "input,textarea"
    ) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!input) {
      throw new Error(`Could not locate input for ${label}`);
    }
    fireEvent.input(input, { target: { value } });
  }
}
