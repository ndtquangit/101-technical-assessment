"use client";

import { ReceiptText } from "lucide-react";
import { useRouter } from "next/navigation";

import { ErrorBoundaryScreen } from "@/components/error-boundary-screen";
import { APP_ROUTES } from "@/config/constants";
import { BUTTON_VARIANT } from "@/config/ui";
import { LANGUAGE } from "@/language/en";

export default function InvoicesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  return (
    <ErrorBoundaryScreen
      icon={ReceiptText}
      title={LANGUAGE.errorBoundary.invoicesTitle}
      description={LANGUAGE.errorBoundary.invoicesDescription}
      error={error}
      actions={[
        { label: LANGUAGE.errorBoundary.retryButton, onClick: reset },
        {
          label: LANGUAGE.errorBoundary.signInButton,
          onClick: () => router.replace(APP_ROUTES.LOGIN),
          variant: BUTTON_VARIANT.OUTLINE,
        },
      ]}
    />
  );
}
