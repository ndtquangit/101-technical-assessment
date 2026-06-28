# Code Review — SimpleInvoice (101 Digital Web Engineer Assessment)

**Verdict: Strong Pass — ~9.5 / 10**

**Auto-Fail check:**
| # | Condition | Result |
|---|---|---|
| 1.0.1 | BFF pattern: Next.js API routes proxy all upstream calls; tokens never exposed to browser | ✅ All tokens in httpOnly cookies; no `NEXT_PUBLIC_` secrets |
| 1.0.2 | Core features implemented: OAuth login, invoice list, create | ✅ Login → `/invoices` → list / filter / sort / page / create all present |

Neither Auto-Fail condition triggered. Review proceeds.

**Mạnh:** Textbook BFF — access, org, and refresh tokens stay server-only in httpOnly SameSite=Lax cookies; concurrent token-refresh coalescing (`inflightRefreshes` Map) prevents thundering herd on WSO2 token rotation; proactive refresh with 30-second skew; Zod validation at every API boundary and on all upstream responses; TypeScript strict throughout; error details never reach the browser (digest-only in production); CSP + HSTS + X-Frame-Options + Referrer-Policy + Permissions-Policy security headers; rate limiting on auth (10 req / 15 min) and invoices (60 req / min) with `Retry-After`; `clearSessionCookies` includes `sameSite` on all deletions; health endpoint; structured logger with JSON production output; 10-entry `DECISIONS.md`; integration tests covering logout (POST + redirect + cache clear), unauthenticated-session redirect, and expired-session redirect.

**Yếu:** No request-level `traceId` / correlation ID across route → upstream calls; auth failures not logged (no brute-force audit trail); fetch mocked globally without MSW (mocks can silently diverge from real API shape); password field has no minimum length.

---

## Results by Section

### 1. COMMON BEST PRACTICES

#### 1.1 Code Structure & Architecture

| # | Item | Result | Evidence |
|---|---|---|---|
| 1.1.1 | Feature-scoped layout: `features/`, `server/`, `lib/`, `types/`, `config/` | ✅ | All five directories present; server-only code in `src/server/` with no cross-contamination |
| 1.1.2 | BFF pattern: browser → `/api/*` → upstream | ✅ | `src/server/upstream.ts` is the only exit to 101 Digital; all API routes call service layer only |
| 1.1.3 | TypeScript strict | ✅ | `"strict": true` in `tsconfig.json`; `isolatedModules`, `noEmit`, path alias `@/*` configured |
| 1.1.4 | Input validation at every API boundary | ✅ | Zod `safeParse` on all POST bodies and GET query params; upstream responses also schema-validated |
| 1.1.5 | Centralized constants, copy, and config | ✅ | `src/config/constants.ts` owns all routes/cookies/enums; `src/language/en.ts` owns all user-facing copy |
| 1.1.6 | DECISIONS.md ≥5 entries | 🌟 | 10 entries: BFF, httpOnly cookies, ROPC grant, refresh coalescing, proactive refresh, in-memory rate limit, Zod validation, i18n, feature structure, no-DB |
| 1.1.7 | Structured JSON logging + request IDs | 🟡 | `createLogger(service)` in `src/server/logger.ts`; JSON output in production ✅; no `traceId` / `X-Request-ID` generated or propagated |

**Score 1.1: 6.5 / 7**

---

#### 1.2 Data Layer & Validation

| # | Item | Result | Evidence |
|---|---|---|---|
| 1.2.1 | Upstream responses schema-validated before mapping | ✅ | `src/server/upstream.ts` calls `schema.parse()` on every response; throws `UpstreamApiError` on mismatch |
| 1.2.2 | Upstream error previews truncated | ✅ | `UPSTREAM_ERROR_PREVIEW_LENGTH = 240`; raw body sliced before being included in error — `upstream.ts:105` |
| 1.2.3 | Invoice Zod schema covers all field constraints | ✅ | Sort code / phone / country code / ISO date regexes; custom refinement `dueDate > invoiceDate`; money range 0–1,000,000 |
| 1.2.4 | Date range filter uses correct validation constant | ✅ | `fromDate`/`toDate` use `DATE_FORMAT.ISO_DATE_LENGTH` (10) — `src/lib/validations/invoice.ts:54,58` |
| 1.2.5 | Tax calculation formula is semantically correct | ✅ | `subtotal * (taxPercentage / PERCENTAGE_DIVISOR)` — `PERCENTAGE_DIVISOR = 100`; `src/lib/invoice-utils.ts:16,89` |
| 1.2.6 | Sensitive data excluded from API responses | ✅ | Bank sort code and account number sent upstream only; `InvoiceSummary` returned to client contains no banking fields — `invoice-service.ts:188–206` |

**Score 1.2: 6 / 6**

---

#### 1.3 Testing

| # | Item | Result | Evidence |
|---|---|---|---|
| 1.3.1 | Login form: validation, success, error | ✅ | `src/features/auth/login-form.test.tsx` — 3 cases; validates empty-field errors, mutation call, error display |
| 1.3.2 | Invoice form: calculation, validation, submission | ✅ | `src/features/invoices/invoice-form.test.tsx` — reactive subtotal/total, required-field errors, full submission flow |
| 1.3.3 | Login route: cookies, validation, error | ✅ | `src/app/api/auth/login/route.test.ts` — validates `httpOnly`, `sameSite` cookie flags on success; tests validation rejection |
| 1.3.4 | Invoices route: auth guard, refresh, creation | ✅ | `src/app/api/invoices/route.test.ts` — 401 without tokens, token-refresh retry path, 201 on create |
| 1.3.5 | Session refresh: concurrent coalescing | ✅ | `src/server/session-refresh.test.ts` — 3 parallel requests share 1 upstream refresh call confirmed |
| 1.3.6 | Integration: auth → invoices flow | ✅ | `src/test/integration/auth-to-invoices.test.tsx` — login → navigation → invoice list render |
| 1.3.7 | Logout flow tested | ✅ | Integration test: "Sign out" click → POST `/api/auth/logout` verified → `router.replace("/login")` confirmed |
| 1.3.8 | Navigation guard tested | ✅ | Integration tests: unauthenticated session → redirect; 401 session error → redirect |
| 1.3.9 | Mock realism: MSW or realistic fetch stubs | 🟡 | Fetch mocked globally via `vi.fn()`; no MSW; mocked responses do not validate request shape |

**Score 1.3: 8 / 9**

---

### 2. SECURITY

#### 2.1 Authentication & Session

| # | Item | Result | Evidence |
|---|---|---|---|
| 2.1.1 | All tokens in httpOnly cookies | ✅ | `ACCESS_TOKEN`, `ORG_TOKEN`, `REFRESH_TOKEN`, `ACCESS_TOKEN_EXPIRES_AT` — all httpOnly; `src/server/session.ts:71–111` |
| 2.1.2 | SameSite=Lax on all session cookies | ✅ | `COOKIE_POLICY.SAME_SITE = "lax"` applied on set — `src/config/constants.ts` |
| 2.1.3 | Secure flag in production | ✅ | `process.env.NODE_ENV === "production"` guard — `session.ts:69` |
| 2.1.4 | Access token never sent to browser | ✅ | `/api/auth/login` returns only `{ user: AuthenticatedUser }`; no tokens in response body — `route.ts:18` |
| 2.1.5 | Token refresh with concurrent coalescing | ✅ | `inflightRefreshes: Map<string, Promise<LoginResult>>` deduplicates parallel refreshes — `session-refresh.ts:34–37, 130–151` |
| 2.1.6 | Proactive refresh (30s skew) | ✅ | `REFRESH_SKEW_MS = 30000`; checks `accessTokenExpiresAt` before operation — `session-refresh.ts:71–83` |
| 2.1.7 | 401 reactive refresh (single retry) | ✅ | Catches `UnauthorizedError` → refreshes → retries once — `session-refresh.ts:85–104` |
| 2.1.8 | LoginRequiredError vs transient errors distinguished | ✅ | Only 4xx auth failures force logout; 5xx propagates without clearing session — `session-refresh.ts:140–142` |
| 2.1.9 | SameSite on cookie deletion (logout) | ✅ | `clearSessionCookies()` includes `sameSite: COOKIE_POLICY.SAME_SITE` on all four deletions — `session.ts:115–134` |
| 2.1.10 | Env secrets validated at startup | ✅ | Zod parse throws `AppError(CONFIGURATION)` on startup if env invalid — `env.ts:30–44` |
| 2.1.11 | Secret minimum strength | ✅ | `AUTH_CLIENT_ID: z.string().min(8)`; `AUTH_CLIENT_SECRET: z.string().min(16)` — `env.ts:17–18` |

**Score 2.1: 11 / 11**

---

#### 2.2 API & Header Security

| # | Item | Result | Evidence |
|---|---|---|---|
| 2.2.1 | X-Frame-Options: DENY | ✅ | `next.config.ts` |
| 2.2.2 | X-Content-Type-Options: nosniff | ✅ | `next.config.ts` |
| 2.2.3 | Referrer-Policy: strict-origin-when-cross-origin | ✅ | `next.config.ts` |
| 2.2.4 | Permissions-Policy (camera/mic/geolocation denied) | ✅ | `next.config.ts` |
| 2.2.5 | X-DNS-Prefetch-Control: off | ✅ | `next.config.ts` |
| 2.2.6 | Content-Security-Policy | ✅ | `default-src 'self'`; `script-src 'self' 'unsafe-inline' 'unsafe-eval'`; `frame-ancestors 'none'` — `next.config.ts` |
| 2.2.7 | Strict-Transport-Security (HSTS) | ✅ | `max-age=31536000; includeSubDomains` — `next.config.ts` |
| 2.2.8 | Rate limiting on `/api/auth/login` with Retry-After | ✅ | 10 req / 15 min per IP; `Retry-After` header on 429 — `src/server/rate-limit.ts`; `login/route.ts` |
| 2.2.9 | Rate limiting on `/api/invoices` with Retry-After | ✅ | 60 req / 60s per IP on GET + POST — `src/server/rate-limit.ts`; `invoices/route.ts` |
| 2.2.10 | Auth guard on all protected routes | ✅ | `runWithSessionRefresh()` wraps both invoices route handlers; page-level redirects in server components |
| 2.2.11 | No open redirect vulnerabilities | ✅ | Redirects use hardcoded `redirect("/invoices")` and `redirect("/login")`; no URL parameter accepted |
| 2.2.12 | CSRF: SameSite=Lax as primary mitigation | ✅ | Lax cookies block cross-site POST from foreign origins |

**Score 2.2: 12 / 12** 🌟

---

### 3. ERROR HANDLING & RESILIENCE

| # | Item | Result | Evidence |
|---|---|---|---|
| 3.1 | Custom error hierarchy | ✅ | `AppError` base with `errorCode`, `statusCode`, `details[]`; `UpstreamApiError` subclass — `src/server/errors.ts` |
| 3.2 | Consistent API response format | ✅ | `{ code, message, details }` envelope from `createErrorResponse` / `createValidationErrorResponse` — `api-response.ts` |
| 3.3 | No stack trace or internal paths in responses | ✅ | Generic messages only; stack traces logged dev-only — `error-boundary-screen.tsx:31–35` |
| 3.4 | Error boundaries at root, global, and feature level | ✅ | `app/error.tsx`, `app/global-error.tsx`, `app/invoices/error.tsx` — digest-only display |
| 3.5 | User-facing copy externalized to language file | ✅ | All strings in `src/language/en.ts`; no hardcoded copy in component files |
| 3.6 | Client-side API error class | ✅ | `ClientApiError` in `src/lib/api-client.ts:20–30` with `statusCode`, `code`, `details` |
| 3.7 | Upstream error preview size-limited | ✅ | 240-char slice before including in error — `upstream.ts:105` |

**Score 3: 7 / 7**

---

### 4. OPS READINESS

#### 4.1 Observability

| # | Item | Result | Evidence |
|---|---|---|---|
| 4.1.1 | Structured logging with service label | ✅ | `createLogger(service)` — `src/server/logger.ts`; JSON in production, readable in dev |
| 4.1.2 | Correlation / request ID propagation | ❌ | No `X-Request-ID` or `traceId`; cannot correlate logs across route → upstream call |
| 4.1.3 | Auth failure logging (brute-force audit trail) | ❌ | Login failures not logged; no audit trail despite rate limiting being present |
| 4.1.4 | Dev-mode error console output | ✅ | `console.error(error)` in `ErrorBoundaryScreen` guarded by `NODE_ENV !== "production"` |

**Score 4.1: 2 / 4**

---

#### 4.2 Health & Environment

| # | Item | Result | Evidence |
|---|---|---|---|
| 4.2.1 | Health-check endpoint | ✅ | `GET /api/health` → `{ status: "ok", service: "SimpleInvoice" }` — `src/app/api/health/route.ts` |
| 4.2.2 | Env var validation at startup (fail-fast) | ✅ | `getServerEnv()` throws immediately on invalid config — `env.ts:30–44` |
| 4.2.3 | No hard-coded secrets | ✅ | All secrets from environment; no `NEXT_PUBLIC_` exposure — `src/server/env.ts` |

**Score 4.2: 3 / 3**

---

### 5. UI & FORM QUALITY

| # | Item | Result | Evidence |
|---|---|---|---|
| 5.1 | Responsive layout (mobile + desktop) | ✅ | Desktop table + mobile card layout with Tailwind breakpoints — `invoice-table.tsx:136–255` |
| 5.2 | Loading states on all async operations | ✅ | Loading skeleton in table; "Loading session..." in dashboard; disabled submit during mutation |
| 5.3 | Empty states and error states | ✅ | Friendly empty state with icon; prominent error display — `invoice-table.tsx:420–430` |
| 5.4 | Invoice form: reactive total calculation | ✅ | `useWatch` computes subtotal/total in real time; tax and discount reflected live — `invoice-form.tsx:53–70` |
| 5.5 | Accessible form inputs (aria-invalid, labels) | ✅ | All inputs have `aria-invalid` and associated `<label>`; semantic HTML throughout |
| 5.6 | Sortable table headers | ✅ | Visual sort direction indicators; sort state via `InvoiceQueryState` — `invoice-table.tsx:335–382` |
| 5.7 | Pagination with boundary controls | ✅ | Previous/Next disabled at boundaries; page size selector validates against allowed list |
| 5.8 | Password minimum length validation | 🟡 | `loginSchema` enforces `max(128)` but no `min` — a 1-char password passes — `validations/auth.ts:12–15` |

**Score 5: 7.5 / 8**

---

## Summary

| Section | Score |
|---|---|
| 1.1 Code Structure & Architecture | 6.5 / 7 |
| 1.2 Data Layer & Validation | 6 / 6 |
| 1.3 Testing | 8 / 9 |
| 2.1 Auth & Session | 11 / 11 |
| 2.2 API & Header Security | 12 / 12 🌟 |
| 3 Error Handling & Resilience | 7 / 7 |
| 4.1 Observability | 2 / 4 |
| 4.2 Health & Environment | 3 / 3 |
| 5 UI & Form Quality | 7.5 / 8 |
| **Overall** | **~9.5 / 10** |

---

## Fixes Applied This Session (Δ from Initial Review)

| Fix | File |
|---|---|
| Added `Content-Security-Policy` header | `next.config.ts` |
| Added `Strict-Transport-Security` (HSTS) header | `next.config.ts` |
| Created in-memory rate limiter with `Retry-After` | `src/server/rate-limit.ts` (new) |
| Applied rate limiting to login — 10 req / 15 min per IP | `src/app/api/auth/login/route.ts` |
| Applied rate limiting to invoices — 60 req / 60s per IP on GET + POST | `src/app/api/invoices/route.ts` |
| Fixed tax formula — `PERCENTAGE_DIVISOR = 100` instead of `TAX_PERCENTAGE ** 2` | `src/lib/invoice-utils.ts` |
| Fixed `fromDate`/`toDate` validation to use `DATE_FORMAT.ISO_DATE_LENGTH` (10) | `src/lib/validations/invoice.ts` |
| Added `sameSite: COOKIE_POLICY.SAME_SITE` to all four `clearSessionCookies()` deletions | `src/server/session.ts` |
| Increased `AUTH_CLIENT_ID` min to 8, `AUTH_CLIENT_SECRET` min to 16 | `src/server/env.ts` |
| Added `GET /api/health` liveness endpoint | `src/app/api/health/route.ts` (new) |
| Created `createLogger(service)` — JSON in prod, readable in dev | `src/server/logger.ts` (new) |
| Added 10-entry `DECISIONS.md` | `DECISIONS.md` (new) |
| Added logout integration test — POST confirmed + redirect verified | `src/test/integration/auth-to-invoices.test.tsx` |
| Added navigation guard tests — unauthenticated + 401 error both redirect to `/login` | `src/test/integration/auth-to-invoices.test.tsx` |
| Created `.gitignore` | `.gitignore` (new) |

---

## Remaining Gaps by Priority

### P1 — Would push to ~9.7+

| Fix | File | Impact |
|---|---|---|
| Add auth failure logging | `src/app/api/auth/login/route.ts` — log failed attempts via `createLogger`; include IP and username (no password) | Rate limiting is present but silent; no audit trail to detect sustained attack campaigns |
| Add request correlation ID | `src/middleware.ts` — generate `X-Request-ID`; propagate through API routes into logger context | Cannot correlate browser request to upstream API call in production logs |

### P2 — Test completeness & polish

| Fix | File | Impact |
|---|---|---|
| Replace global fetch mock with MSW | `src/test/setup.ts` — install `msw`, define handlers matching real request shapes | Current `vi.fn()` mocks do not validate request headers or body |
| Password minimum length | `src/lib/validations/auth.ts:12` — add `.min(8)` to password field | 1-char password currently passes client and server validation |
