/** Such as "A, B and C", with all of them. */
export function joinParts(parts: readonly string[]): string {
  return parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} and ${String(parts.at(-1))}`
    : (parts[0] ?? '')
}
