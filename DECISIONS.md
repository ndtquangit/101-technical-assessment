# Architectural Decisions

## 1. BFF (Backend for Frontend) Pattern

**Decision:** All upstream API calls go through Next.js API routes (`/api/*`). The browser never calls 101 Digital directly.

**Why:** Keeps `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET`, and user tokens server-only. If the browser held an access token, any XSS vulnerability would immediately expose it. With BFF, even a successful XSS cannot extract tokens from httpOnly cookies.

**Trade-off:** Every authenticated request has an extra hop (browser → Next.js route → upstream). Acceptable for an invoice dashboard where latency is not sub-millisecond critical.

---

## 2. httpOnly SameSite=Lax Cookies for Token Storage

**Decision:** Access token, org token, refresh token, and token expiry are all stored in httpOnly, SameSite=Lax cookies. They are never placed in `localStorage`, `sessionStorage`, or a React Query cache value visible to JavaScript.

**Why:** httpOnly prevents JavaScript from reading the cookie value, blocking token theft via XSS. SameSite=Lax prevents the browser from sending cookies on cross-site POST requests (CSRF mitigation) while still allowing same-site navigation and form submissions.

**Trade-off:** Cannot easily share session state across subdomains without a shared cookie domain configuration. Acceptable for a single-domain app.

---

## 3. OAuth2 Password Grant Flow

**Decision:** Login uses the Resource Owner Password Credentials (ROPC) grant — the user's username and password are exchanged directly for tokens via the `/oauth2/token` endpoint.

**Why:** The 101 Digital sandbox only exposes a password-grant endpoint. A more modern choice (Authorization Code + PKCE) requires an identity provider that supports browser redirects.

**TODO(prod):** If 101 Digital exposes an authorization endpoint, migrate to Authorization Code + PKCE to eliminate password handling in the BFF layer entirely.

---

## 4. Concurrent Token Refresh Coalescing

**Decision:** `session-refresh.ts` uses a `Map<string, Promise<LoginResult>>` keyed by refresh token. If multiple parallel requests trigger a refresh simultaneously, only one upstream token-exchange call is made; the others await the same promise.

**Why:** WSO2 rotates the refresh token on every use. If two parallel requests both try to refresh with the same token, the second one will be rejected with a 401 (the token was already consumed by the first). Coalescing prevents this race condition.

---

## 5. Proactive Token Refresh (30-Second Skew)

**Decision:** Before executing any authenticated upstream call, `session-refresh.ts` checks if the access token expires within the next 30 seconds (`ACCESS_TOKEN_REFRESH_SKEW_SECONDS`). If so, it refreshes proactively rather than waiting for a 401.

**Why:** Eliminates the user-visible error that would occur if a token expired between the check and the upstream call (TOCTOU window). 30 seconds gives comfortable headroom for slow upstream responses.

---

## 6. In-Memory Rate Limiting

**Decision:** `src/server/rate-limit.ts` implements a fixed-window rate limiter using a module-scope `Map`. Login is limited to 10 requests per 15 minutes per IP; invoice endpoints to 60 requests per minute per IP.

**Why:** Provides meaningful brute-force protection without adding infrastructure dependencies for a single-instance deployment.

**TODO(prod):** Replace with Redis-backed rate limiting (e.g. Upstash Ratelimit) for multi-instance deployments. The in-memory store is not shared across processes and resets on restart.

---

## 7. Zod Validation at Every API Boundary

**Decision:** Every POST body, GET query string, and upstream API response is validated with a Zod schema before use. Unknown fields on upstream responses are allowed via `.passthrough()` to avoid breaking on non-breaking upstream additions.

**Why:** Fails fast with a clear error rather than propagating `undefined` or wrong types deep into the call stack. Upstream passthrough avoids brittle coupling to the exact upstream response shape.

---

## 8. Centralized Copy in `src/language/en.ts`

**Decision:** All user-facing strings (labels, error messages, placeholders) live in a single language file rather than being inlined in components.

**Why:** Makes it straightforward to audit what the user sees (including error messages that might leak internal details), and provides a clear extension point if localization is added later.

---

## 9. Feature-Scoped Folder Structure

**Decision:** Feature code lives under `src/features/{auth,invoices}/` rather than a flat `src/components/` hierarchy. Each feature owns its components and React Query hooks.

**Why:** Keeps the dependency graph local — `features/auth/` only imports from `lib/`, `types/`, and `server/`. Adding or removing a feature does not scatter changes across a global components folder.

---

## 10. No Direct Database Access

**Decision:** The app has no database. All persistent state lives in the 101 Digital upstream APIs.

**Why:** The assessment scope is frontend engineering. Adding a local DB would introduce migration, seeding, and schema complexity without demonstrating additional frontend skills. Session state is held in server-side cookies; no server-side persistence is needed.
