let captured = 0

// Titles are unique, so every Idea a helper captures gets one of its own.
export function uniqueTitle(): string {
  captured += 1
  return `Idea ${String(captured)}`
}
