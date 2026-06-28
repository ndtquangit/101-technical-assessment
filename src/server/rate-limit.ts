import { NextRequest, NextResponse } from "next/server";

interface RateLimitWindow {
  count: number;
  resetAt: number;
}

// TODO(prod): Replace with Redis-backed rate limiting (e.g. Upstash Ratelimit) for multi-instance deployments.
// This in-memory store is scoped to a single process and resets on restart.
const windows = new Map<string, RateLimitWindow>();

export interface RateLimitConfig {
  /** Max requests allowed within the window. */
  limit: number;
  /** Window duration in milliseconds. */
  windowMs: number;
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const window = windows.get(key);

  if (!window || now >= window.resetAt) {
    windows.set(key, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (window.count >= config.limit) {
    const retryAfterSeconds = Math.ceil((window.resetAt - now) / 1_000);
    return { allowed: false, retryAfterSeconds };
  }

  window.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getRateLimitKey(request: NextRequest, prefix: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  return `${prefix}:${ip}`;
}

export function createRateLimitResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { code: "RATE_LIMITED", message: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    }
  );
}
