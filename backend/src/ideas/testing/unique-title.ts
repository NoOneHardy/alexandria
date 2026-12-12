let captured = 0

export function uniqueTitle(): string {
  captured += 1
  return `Idea ${String(captured)}`
}
