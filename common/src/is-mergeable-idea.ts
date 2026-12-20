import type {Idea} from './idea-schema.ts'
import {isMergedOriginal} from './is-merged-original.ts'

export function isMergeableIdea(
  idea: Pick<Idea, 'stage' | 'mergedIntoTitle'>
): boolean {
  return (
    idea.stage !== null && idea.stage !== 'graduated' && !isMergedOriginal(idea)
  )
}
