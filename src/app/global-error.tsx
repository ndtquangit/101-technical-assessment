"use client";

import { LANGUAGE } from "@/language/en";

import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <main
          role="alert"
          className="flex min-h-screen items-center justify-center px-4 py-10"
        >
          <div className="w-full max-w-md rounded-lg border bg-background p-6 shadow-sm">
            <h1 className="text-lg font-semibold tracking-normal">
              {LANGUAGE.errorBoundary.globalTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {LANGUAGE.errorBoundary.globalDescription}
            </p>
            {error.digest ? (
              <p className="mt-3 text-xs text-muted-foreground">
                {LANGUAGE.errorBoundary.errorIdLabel}: <code>{error.digest}</code>
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                {LANGUAGE.errorBoundary.retryButton}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-10 items-center justify-center rounded-lg border px-4 text-sm font-medium"
              >
                {LANGUAGE.errorBoundary.reloadButton}
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
