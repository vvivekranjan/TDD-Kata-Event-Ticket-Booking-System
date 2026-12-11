const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Checks whether a string is formatted as a valid UUID. */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}
