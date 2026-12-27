import {DAY_MS} from '../../shared/services/day-ms'

// More would lie over each other on a small phone.
const MOST_LABELS = 7
// So that every January stands among them.
const MONTHS_BETWEEN_LABELS = [1, 2, 3, 6]
const MONTHS_PER_YEAR = 12

const monthFormat = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  timeZone: 'UTC'
})
const yearFormat = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric',
  timeZone: 'UTC'
})

interface TimelineMonth {
  day: number
  label: string
}

/** The months that begin on the timeline, or only some of them on a long one. */
export function listTimelineMonths(
  firstDay: number,
  lastDay: number
): TimelineMonth[] {
  const months = listMonthsBetween(firstDay, lastDay)
  const between = chooseMonthsBetweenLabels(months)
  return months
    .filter((month) => month % between === 0)
    .map((month) => {
      const day = findFirstDayOf(month)
      const isYear = between > 1 && month % MONTHS_PER_YEAR === 0
      return {
        day,
        label: (isYear ? yearFormat : monthFormat).format(day * DAY_MS)
      }
    })
}

// Months are counted from the year 0.
function listMonthsBetween(firstDay: number, lastDay: number): number[] {
  const first = new Date(firstDay * DAY_MS)
  const months: number[] = []
  let month = first.getUTCFullYear() * MONTHS_PER_YEAR + first.getUTCMonth()
  while (findFirstDayOf(month) <= lastDay) {
    if (findFirstDayOf(month) > firstDay) months.push(month)
    month += 1
  }
  return months
}

function findFirstDayOf(month: number): number {
  return (
    Date.UTC(Math.floor(month / MONTHS_PER_YEAR), month % MONTHS_PER_YEAR) /
    DAY_MS
  )
}

function chooseMonthsBetweenLabels(months: readonly number[]): number {
  const hasRoom = (between: number): boolean =>
    months.filter((month) => month % between === 0).length <= MOST_LABELS
  const withinYear = MONTHS_BETWEEN_LABELS.find(hasRoom)
  if (withinYear !== undefined) return withinYear
  let between = MONTHS_PER_YEAR
  while (!hasRoom(between)) between += MONTHS_PER_YEAR
  return between
}
