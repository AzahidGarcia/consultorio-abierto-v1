// Converts an array of objects to a UTF-8 CSV string with BOM (for Excel compatibility).
export function toCsv(rows: Record<string, unknown>[], columns: { key: string; label: string }[]): string {
  const escape = (v: unknown): string => {
    if (v === null || v === undefined) return ''
    let s = String(v)
    // Evita "inyección de fórmulas": un texto que empieza con = + - @ se
    // ejecutaría como fórmula al abrir el CSV en Excel/Sheets.
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    s = s.replace(/"/g, '""')
    return /[",\n\r]/.test(s) ? `"${s}"` : s
  }

  const header = columns.map((c) => escape(c.label)).join(',')
  const body = rows.map((row) =>
    columns.map((c) => escape(row[c.key])).join(',')
  ).join('\n')

  // BOM makes Excel recognise UTF-8
  return '﻿' + header + '\n' + body
}

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
