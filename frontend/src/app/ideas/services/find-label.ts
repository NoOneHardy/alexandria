// A Contribution stores the raw value it set, not its label.
export function findLabel<Value extends string>(
  {options}: {options: readonly Value[]},
  labels: Record<Value, string>,
  value: string | null
): string {
  const known = options.find((option) => option === value)
  return known === undefined ? String(value) : labels[known]
}
