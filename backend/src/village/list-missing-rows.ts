export function listMissingRows<Row extends Record<string, unknown>>({
  rows,
  missingFrom
}: {
  rows: Row[]
  missingFrom: Row[]
}): Row[] {
  const knownKeys = new Set(missingFrom.map(formatRowKey))
  return rows.filter((row) => !knownKeys.has(formatRowKey(row)))
}

function formatRowKey(row: Record<string, unknown>): string {
  return JSON.stringify(
    Object.entries(row).sort(([a], [b]) => (a < b ? -1 : 1))
  )
}
