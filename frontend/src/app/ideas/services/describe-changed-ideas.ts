import {joinTitles} from '../../shared/services/join-titles'
import type {ChangedIdea} from '../models/changed-idea'
import type {DescribedChanges} from '../models/described-changes'

/** Says what others changed on the Ideas of a Merge since they were shown. */
export function describeChangedIdeas(
  ideas: readonly ChangedIdea[]
): DescribedChanges {
  const [first, ...others] = ideas
  if (first !== undefined && first.onlyChange !== null && others.length === 0) {
    return {sentence: `${first.onlyChange} on “${first.title}”`, listed: []}
  }
  return {
    sentence: `${joinTitles(ideas.map(({title}) => title))} changed`,
    listed: ideas.flatMap(({title, onlyChange, changes}) =>
      (onlyChange === null ? changes : [onlyChange]).map((change) =>
        ideas.length > 1 ? `“${title}”: ${change}` : change
      )
    )
  }
}
