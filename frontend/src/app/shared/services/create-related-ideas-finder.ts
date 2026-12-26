import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {RelatedMatch} from '../models/related-match'
import {createCloseMatchFinder} from './create-close-match-finder'
import {followMerges} from './follow-merges'

const RELATED_IDEAS_MAX_COUNT = 3

type WrittenText = Pick<CaptureIdeaDraft, 'title' | 'coreStatement'>

/** Finds the Ideas that share words with a new one, the closest first. */
export function createRelatedIdeasFinder(
  ideas: readonly Idea[]
): (text: WrittenText) => RelatedMatch[] {
  const findMatches = createCloseMatchFinder(
    // Each with the Idea at the end of its Merges.
    ideas.map((matched) => ({matched, idea: followMerges(matched, ideas)})),
    ({matched, idea}) => ({
      title: matched.title,
      text: matched.coreStatement,
      // An Idea and the originals merged into it repeat each other's words.
      countsAs: idea.id
    })
  )

  return ({title, coreStatement}) => {
    const related = new Map<string, RelatedMatch>()
    for (const {entry} of findMatches({title, text: coreStatement})) {
      const {matched, idea} = entry
      if (isMergedOriginal(idea) || related.has(idea.id)) continue
      related.set(idea.id, {
        idea,
        mergedOriginalTitle: idea === matched ? null : matched.title
      })
      if (related.size === RELATED_IDEAS_MAX_COUNT) break
    }
    return [...related.values()]
  }
}
