import type {Problem} from '@alexandria/common/problem-schema'
import type {CloseMatch} from '../models/close-match'

const CLEARLY_CLOSER_FACTOR = 1.25

/**
 * While someone types, two rows that are about as close would change places
 * again and again, and a press could hit the wrong one.
 */
export function keepOrderOfCloseCalls(
  matches: CloseMatch<Problem>[],
  shown: CloseMatch<Problem>[] = []
): CloseMatch<Problem>[] {
  const findPlace = ({entry}: CloseMatch<Problem>): number => {
    const place = shown.findIndex((row) => row.entry.id === entry.id)
    return place === -1 ? shown.length : place
  }
  const rows: CloseMatch<Problem>[] = []
  for (const match of matches.toSorted(
    (match, other) => findPlace(match) - findPlace(other)
  )) {
    const overtaken = rows.findIndex(
      ({points}) => match.points > points * CLEARLY_CLOSER_FACTOR
    )
    rows.splice(overtaken === -1 ? rows.length : overtaken, 0, match)
  }
  return rows
}
