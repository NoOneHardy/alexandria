let created = 0

export function uniqueProblemTitle(): string {
  created += 1
  return `Problem ${String(created)}`
}
