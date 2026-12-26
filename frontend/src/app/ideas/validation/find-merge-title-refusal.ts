import type {Idea} from '@alexandria/common/idea-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../shared/validation/idea-title-taken-message'
import {TITLE_OF_ORIGINAL_MESSAGE} from './title-of-original-message'

/** Why a new Spark can't have this Title, or null when it can. */
export function findMergeTitleRefusal(
  title: string,
  originals: readonly Idea[],
  allIdeas: readonly Idea[]
): string | null {
  const hasTitle = (idea: Idea): boolean => isSameTitle(idea.title, title)
  if (originals.some(hasTitle)) return TITLE_OF_ORIGINAL_MESSAGE
  return allIdeas.some(hasTitle) ? IDEA_TITLE_TAKEN_MESSAGE : null
}
