import { DATE_FORMAT } from "@/config/constants";

export function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, DATE_FORMAT.ISO_DATE_LENGTH);
}

export function addCalendarDays(date: Date, days: number): Date {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

export function isDateRangeValid(fromDate: string, toDate: string): boolean {
  if (!fromDate || !toDate) {
    return true;
  }

  return fromDate <= toDate;
}
