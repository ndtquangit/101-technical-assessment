import { LANGUAGE } from "@/language/en";

const DISPLAY_LOCALE = "en-GB";

export function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat(DISPLAY_LOCALE, {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDateForDisplay(value: string): string {
  if (!value) {
    return LANGUAGE.common.notSet;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
