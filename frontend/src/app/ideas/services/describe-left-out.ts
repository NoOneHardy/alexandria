import {joinTitles} from '../../shared/services/join-titles'

/** Names the Ideas that left a Merge because they can't be merged any more. */
export function describeLeftOut(titles: readonly string[]): string {
  return `${joinTitles(titles)} can no longer be merged and ${titles.length === 1 ? 'was' : 'were'} left out`
}
