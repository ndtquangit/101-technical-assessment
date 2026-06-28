# SimpleInvoice

SimpleInvoice is a Next.js and TypeScript implementation of the 101 Digital Web Engineer assessment. The app provides a secure invoice workspace with login, invoice creation, invoice listing, search, filtering, sorting, pagination, and invoice detail viewing.

## Assessment Coverage

The implementation covers the requested scope:

- Login against the 101 Digital OAuth endpoint.
- Fetch the authenticated user profile and organisation token.
- Use `/invoices` as the authenticated landing page.
- List invoices from the invoice service.
- Search invoices by invoice number.
- Filter invoices by status and date range.
- Sort invoices by API-supported date fields.
- Paginate invoice results.
- Create a single-line invoice.
- View invoice details from the list.
- Keep API credentials and tokens out of browser-accessible code.
- Include focused automated tests for validation, routing, auth flow, invoice UI, and session refresh behavior.

Edit and delete invoice actions are intentionally not implemented because they are outside the assessment requirements and are not part of the supplied Postman flow.

## Tech Stack

- Next.js App Router
- TypeScript
- React Query
- React Hook Form
- Zod
- Tailwind CSS
- Vitest and React Testing Library

## Project Structure

```text
src/app
  App routes and API route handlers.

src/app/api
  Server-side BFF endpoints used by the browser.

src/server
  Server-only environment parsing, session cookies, upstream API client,
  auth service, invoice service, and refresh-token retry handling.

src/features
  Feature-level UI and hooks for auth and invoices.

src/components/ui
  Small reusable UI primitives.

src/lib
  Validation schemas, date/format utilities, and client request helpers.

src/types
  Explicit domain types for auth and invoice data.

src/config
  Central constants for routes, upstream paths, headers, cookie names,
  invoice defaults, enum-like values, and UI constants.

src/language
  User-facing copy in one place.
```

## Environment

Create `.env.local` from `.env.example`:

```bash
AUTH_BASE_URL=https://is-wso2-dev.101digital.io
API_BASE_URL=https://api-neobank-dev.101digital.io
AUTH_CLIENT_ID=replace-with-sandbox-client-id
AUTH_CLIENT_SECRET=replace-with-sandbox-client-secret
```

`AUTH_CLIENT_ID` and `AUTH_CLIENT_SECRET` must come from the supplied Postman environment or assessment credentials.

Do not expose these values through `NEXT_PUBLIC_*`. The app reads them only from server-side code.

## Running Locally

Install dependencies:

```bash
yarn install
```

Start the development server:

```bash
yarn dev
```

Open:

```text
http://localhost:3000
```

The root route redirects to `/login` when unauthenticated and to `/invoices` when a valid session exists.

## Verification

Run the full local check before submitting:

```bash
yarn typecheck
yarn lint
yarn test
yarn build
```

Current verification result before packaging:

```text
typecheck: passed
lint: passed
test: 8 files passed, 33 tests passed
build: passed
```

## Authentication And Session Handling

The browser never calls the 101 Digital services directly. It only calls local `/api/*` routes.

Login flow:

1. The client posts username and password to `/api/auth/login`.
2. The server exchanges credentials at the OAuth token endpoint.
3. The server calls the membership profile endpoint to retrieve the organisation token.
4. Access token, refresh token, organisation token, and access-token expiry metadata are stored in httpOnly SameSite cookies.
5. The response returns only the user profile shape needed by the UI.

Refresh behavior:

- If an access token is close to expiry, the server refreshes it before calling upstream APIs.
- If an upstream request returns `401`, the server refreshes the access token and retries the original operation once.
- Concurrent refresh attempts for the same refresh token are coalesced so only one token exchange is sent upstream.
- When refresh fails, session cookies are cleared and the user is asked to sign in again.

## Invoice Flow

Invoice list requests go through `/api/invoices`:

- Query params are validated by Zod before calling the upstream invoice service.
- Search, status filter, date range, sorting, and pagination are passed through to the API.
- The upstream response is mapped to a small `InvoiceSummary` type used by the UI.

Invoice creation also goes through `/api/invoices`:

- The client submits a typed single-line invoice form.
- The server validates the payload again.
- The server builds the upstream invoice payload with central invoice defaults and constants.
- `Operation-Mode: SYNC` is sent by the BFF route.

## UI Notes

The authenticated workspace uses a CMS-style layout:

- Left sidebar navigation.
- `/invoices` as the default screen.
- Filter bar above the invoice list.
- Scrollable invoice table/list area with fixed page layout.
- New invoice drawer.
- Invoice details drawer opened from the table action column.
- Responsive mobile card list.

## Security Notes

- No token is stored in `localStorage` or `sessionStorage`.
- Access, refresh, organisation, and expiry cookies are httpOnly.
- Client secret remains server-only.
- Server routes validate input with Zod.
- Upstream responses are schema-checked before being mapped.
- Basic security headers are configured in `next.config.ts`.
- `.env.local`, `node_modules`, `.next`, and TypeScript build info are excluded from the submitted source package.

## Packaging

Before zipping for submission, the source package should include the application source, config files, lockfile, and `.env.example`.

Do not include:

- `node_modules`
- `.next`
- `.env.local`
- `tsconfig.tsbuildinfo`
- coverage output

After extracting the package, the reviewer can run:

```bash
yarn install
cp .env.example .env.local
yarn dev
```

Then fill in the sandbox credentials in `.env.local`.
