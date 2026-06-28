"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2, LockKeyhole, ReceiptText, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";

import { APP } from "@/config/constants";
import { BUTTON_TYPE } from "@/config/ui";
import { useLoginMutation } from "@/features/auth/hooks/use-auth-queries";
import { ClientApiError } from "@/lib/api-client";
import { LANGUAGE } from "@/language/en";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import type { LoginResponse } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LoginFormProps {
  onAuthenticated: (response: LoginResponse) => void;
}

const LOGIN_DEFAULT_VALUES: LoginInput = {
  username: "",
  password: "",
};

export function LoginForm({ onAuthenticated }: LoginFormProps) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: LOGIN_DEFAULT_VALUES,
    mode: "onBlur",
  });

  const loginMutation = useLoginMutation({
    onAuthenticated,
  });

  const submitError =
    loginMutation.error instanceof ClientApiError
      ? loginMutation.error.message
      : loginMutation.error
        ? LANGUAGE.auth.fallbackError
        : "";

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-[linear-gradient(135deg,var(--surface-app)_0%,var(--surface-soft)_100%)] px-4 py-8">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-lg border bg-background shadow-sm md:grid-cols-[1fr_420px]">
        <div className="flex min-h-80 flex-col justify-between bg-primary px-8 py-8 text-primary-foreground">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-foreground/15">
              <ReceiptText className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold">{APP.NAME}</span>
          </div>
          <div className="max-w-md space-y-4">
            <h1 className="text-3xl font-semibold tracking-normal">
              {LANGUAGE.auth.heroTitle}
            </h1>
            <p className="text-sm leading-6 text-primary-foreground/80">
              {LANGUAGE.auth.heroDescription}
            </p>
          </div>
        </div>

        <form
          className="flex flex-col gap-5 px-6 py-8 sm:px-8"
          onSubmit={form.handleSubmit((values) => loginMutation.mutate(values))}
        >
          <div className="space-y-1">
            <div className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <KeyRound className="size-4" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold tracking-normal">
              {LANGUAGE.auth.signInTitle}
            </h2>
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">{LANGUAGE.auth.usernameLabel}</Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="username"
                autoComplete="username"
                className="h-10 rounded-lg pl-9"
                aria-invalid={Boolean(form.formState.errors.username)}
                {...form.register("username")}
              />
            </div>
            <FieldError message={form.formState.errors.username?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{LANGUAGE.auth.passwordLabel}</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                className="h-10 rounded-lg pl-9"
                aria-invalid={Boolean(form.formState.errors.password)}
                {...form.register("password")}
              />
            </div>
            <FieldError message={form.formState.errors.password?.message} />
          </div>

          {submitError ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {submitError}
            </p>
          ) : null}

          <Button
            type={BUTTON_TYPE.SUBMIT}
            className="h-10 rounded-lg"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound aria-hidden="true" />
            )}
            {LANGUAGE.auth.signInButton}
          </Button>
        </form>
      </section>
    </main>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}
