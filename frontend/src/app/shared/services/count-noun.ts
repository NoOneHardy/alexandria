/** Such as "2 Problems", or null when there is none. */
export function countNoun(count: number, noun: string): string | null {
  if (count === 0) return null
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`
}
