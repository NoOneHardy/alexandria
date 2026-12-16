import type {DatedProblem} from '../problems/index.ts'

interface DatedEntry {
  date: Date | null
  problem: Pick<DatedProblem, 'title'>
}

// Undated entries come first, then the earliest; entries dated alike go by
// their Problem's Title.
export function compareDatedProblems(a: DatedEntry, b: DatedEntry): number {
  const timeA = a.date?.getTime() ?? null
  const timeB = b.date?.getTime() ?? null
  if (timeA !== timeB) {
    if (timeA === null) return -1
    if (timeB === null) return 1
    return timeA - timeB
  }
  const titleA = a.problem.title.toLowerCase()
  const titleB = b.problem.title.toLowerCase()
  if (titleA === titleB) return 0
  return titleA < titleB ? -1 : 1
}
