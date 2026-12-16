interface DatedTitle {
  date: Date | null
  title: string
}

// Undated entries come first, then the earliest; entries dated alike go by
// Title.
export function compareDatedTitles(a: DatedTitle, b: DatedTitle): number {
  const timeA = a.date?.getTime() ?? null
  const timeB = b.date?.getTime() ?? null
  if (timeA !== timeB) {
    if (timeA === null) return -1
    if (timeB === null) return 1
    return timeA - timeB
  }
  const titleA = a.title.toLowerCase()
  const titleB = b.title.toLowerCase()
  if (titleA === titleB) return 0
  return titleA < titleB ? -1 : 1
}
