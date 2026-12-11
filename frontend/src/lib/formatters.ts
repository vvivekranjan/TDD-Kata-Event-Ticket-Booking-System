const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Formats integer minor units (cents/paise) into localized currency display. */
export function formatCurrencyFromCents(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

/** Formats a UTC ISO timestamp in the user's local timezone. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return dateTimeFormatter.format(date);
}

/** Converts a datetime-local input value into a UTC ISO string. */
export function toUtcIsoFromLocalInput(localValue: string): string {
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** Converts a UTC ISO string into a datetime-local input string (YYYY-MM-DDTHH:mm). */
export function toLocalInputFromUtcIso(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMinutes = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offsetMinutes * 60_000);
  return local.toISOString().slice(0, 16);
}
