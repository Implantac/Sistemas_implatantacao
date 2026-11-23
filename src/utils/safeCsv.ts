/** Serialize a CSV value and neutralize spreadsheet formula prefixes.
 * The apostrophe is an intentional export-only change for risky cells.
 */
export function safeCsvCell(value: unknown): string {
  const text = value == null ? '' : String(value);
  // Spreadsheet applications may interpret leading controls or whitespace followed
  // by a formula operator as executable content, even inside quoted CSV fields.
  const unsafe = /^[\t\r\n]/.test(text) || /^\s*[=+\-@]/.test(text);
  const safe = unsafe ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function safeCsv(rows: readonly (readonly unknown[])[]): string {
  return rows.map(row => row.map(safeCsvCell).join(',')).join('\r\n');
}
