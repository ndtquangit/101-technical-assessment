// @vitest-environment jsdom

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/features/auth/login-form";
import { LANGUAGE } from "@/language/en";
import { renderWithQueryClient } from "@/test/render";
import type { LoginResponse } from "@/types/auth";

const USERNAME = "94756921275";
const PASSWORD = "Password@12345";

const USER: LoginResponse = {
  user: {
    userId: "user-id",
    username: USERNAME,
    firstName: "Test",
    lastName: "User",
    displayName: "Test User",
    organisationId: "organisation-id",
    organisationName: "Organisation",
    roleName: "Admin",
  },
};

describe("LoginForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("blocks submission and surfaces validation errors when fields are empty", async () => {
    const onAuthenticated = vi.fn();
    renderWithQueryClient(<LoginForm onAuthenticated={onAuthenticated} />);

    fireEvent.click(
      screen.getByRole("button", { name: LANGUAGE.auth.signInButton })
    );

    await waitFor(() => {
      expect(
        screen.getByText(LANGUAGE.validation.auth.usernameRequired)
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(LANGUAGE.validation.auth.passwordRequired)
    ).toBeInTheDocument();
    expect(onAuthenticated).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("submits credentials to the BFF login endpoint and invokes onAuthenticated on success", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(async () =>
      new Response(JSON.stringify(USER), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const onAuthenticated = vi.fn();

    renderWithQueryClient(<LoginForm onAuthenticated={onAuthenticated} />);

    fireEvent.input(screen.getByLabelText(LANGUAGE.auth.usernameLabel), {
      target: { value: USERNAME },
    });
    fireEvent.input(screen.getByLabelText(LANGUAGE.auth.passwordLabel), {
      target: { value: PASSWORD },
    });
    fireEvent.click(
      screen.getByRole("button", { name: LANGUAGE.auth.signInButton })
    );

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalled();
    });
    expect(onAuthenticated.mock.calls[0][0]).toEqual(USER);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual({
      username: USERNAME,
      password: PASSWORD,
    });
  });

  it("renders the server error message when the login endpoint rejects", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: "UNAUTHORIZED",
          message: "Invalid credentials",
          details: [],
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );
    const onAuthenticated = vi.fn();

    renderWithQueryClient(<LoginForm onAuthenticated={onAuthenticated} />);

    fireEvent.change(screen.getByLabelText(LANGUAGE.auth.usernameLabel), {
      target: { value: USERNAME },
    });
    fireEvent.change(screen.getByLabelText(LANGUAGE.auth.passwordLabel), {
      target: { value: PASSWORD },
    });
    fireEvent.click(
      screen.getByRole("button", { name: LANGUAGE.auth.signInButton })
    );

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeInTheDocument();
    });
    expect(onAuthenticated).not.toHaveBeenCalled();
  });
});
