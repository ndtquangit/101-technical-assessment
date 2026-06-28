"use client";

import { AlertTriangle, type LucideIcon } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { BUTTON_TYPE, BUTTON_VARIANT } from "@/config/ui";
import { LANGUAGE } from "@/language/en";

interface ErrorBoundaryAction {
  label: string;
  onClick: () => void;
  variant?: (typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT];
}

interface ErrorBoundaryScreenProps {
  title: string;
  description: string;
  error: Error & { digest?: string };
  actions: readonly ErrorBoundaryAction[];
  icon?: LucideIcon;
}

export function ErrorBoundaryScreen({
  title,
  description,
  error,
  actions,
  icon: Icon = AlertTriangle,
}: ErrorBoundaryScreenProps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error(error);
    }
  }, [error]);

  return (
    <section
      role="alert"
      className="flex min-h-[60vh] flex-1 items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-md rounded-lg border bg-background p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-normal">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>

        {error.digest ? (
          <p className="mt-4 text-xs text-muted-foreground">
            {LANGUAGE.errorBoundary.errorIdLabel}: <code>{error.digest}</code>
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button
              key={action.label}
              type={BUTTON_TYPE.BUTTON}
              variant={action.variant ?? BUTTON_VARIANT.DEFAULT}
              className="rounded-lg"
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
