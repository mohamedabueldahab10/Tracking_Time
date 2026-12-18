/** Quotes a value, and stops spreadsheets from running it as a formula. */
function cell(value: string | number | null): string {
  const text = String(value ?? '');
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(cell).join(','));
  // The byte order mark makes Excel read Arabic names as UTF-8.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
