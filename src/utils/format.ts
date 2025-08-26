// Formatting helpers for displaying numeric identifiers compactly
// Example: 1.00 -> "1", 1.10 -> "1.1", 1.01 -> "1.01"

export function formatDecimalCompact(value?: number | string | null): string {
  if (value === null || value === undefined) return "";
  // Normalize to string without locale formatting
  const s = typeof value === "number" ? value.toString() : String(value);
  if (!s.includes(".")) return s;

  const [intPart, fracRaw] = s.split(".");

  // If the fractional part is all zeros, drop it entirely (1.00 -> "1")
  if (/^0+$/.test(fracRaw)) return intPart;

  // Otherwise, drop only leading zeros (1.01 -> "1.1", 1.10 -> "1.10")
  const frac = fracRaw.replace(/^0+/, "");
  return `${intPart}.${frac}`;
}

// If the title already starts with a number prefix like "1" or "1.1", return it unchanged.
// Otherwise, prefix the formatted lessonNumber when provided.
export function withLessonNumberPrefix(
  title?: string | null,
  lessonNumber?: number | string | null
): string {
  const t = title ?? "";
  const hasNumericPrefix = /^\s*\d+(?:\.\d+)?\b/.test(t);
  if (hasNumericPrefix) return t;
  const formatted = formatDecimalCompact(lessonNumber);
  return formatted ? `${formatted} ${t}`.trim() : t;
}

