import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../shared/validation/idea-title-taken-message'
import {TITLE_OF_ORIGINAL_MESSAGE} from './title-of-original-message'

/** For a Title the backend refused, by the Idea that holds it. */
export function explainTakenMergeTitle(
  holderId: string,
  originals: readonly Idea[]
): string {
  return originals.some(({id}) => id === holderId)
    ? TITLE_OF_ORIGINAL_MESSAGE
    : IDEA_TITLE_TAKEN_MESSAGE
}
