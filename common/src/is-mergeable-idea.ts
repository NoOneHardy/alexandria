import type {Idea} from './idea-schema.ts'

export function isMergeableIdea({
  stage,
  mergedIntoTitle
}: Pick<Idea, 'stage' | 'mergedIntoTitle'>): boolean {
  return stage !== null && stage !== 'graduated' && mergedIntoTitle === null
}
