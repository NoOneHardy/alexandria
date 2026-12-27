import {joinParts} from './join-parts'

const LISTED_IN_FULL_MAX = 3
const SHOWN_OF_MANY = 2

/** Such as "A, B and C", or "A, B and 4 more" when there are many. */
export function joinTitles(titles: readonly string[]): string {
  return joinParts(
    titles.length > LISTED_IN_FULL_MAX
      ? [
          ...titles.slice(0, SHOWN_OF_MANY),
          `${String(titles.length - SHOWN_OF_MANY)} more`
        ]
      : titles
  )
}
