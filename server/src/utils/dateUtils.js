const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Returns the current UTC month key formatted as YYYY-MM.
 */
export function getCurrentMonthKey(referenceDate = new Date()) {
  const year = referenceDate.getUTCFullYear();
  const month = String(referenceDate.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Returns [startInclusive, endExclusive) UTC Date range for a YYYY-MM string.
 */
export function getMonthDateRange(monthKey) {
  if (!MONTH_REGEX.test(monthKey)) {
    throw new Error(`Invalid month format: ${monthKey}. Expected YYYY-MM.`);
  }
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));
  return { start, end };
}

/**
 * Offsets a YYYY-MM key by deltaMonths (negative or positive).
 */
export function shiftMonthKey(monthKey, deltaMonths) {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + deltaMonths, 1));
  return getCurrentMonthKey(date);
}

/**
 * Returns an array of the last `count` month keys ending with `endMonthKey`.
 */
export function getMonthSequence(endMonthKey, count = 6) {
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(shiftMonthKey(endMonthKey, -i));
  }
  return months;
}

/**
 * Escapes a single CSV field and neutralizes formula injection prefixes.
 */
export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
