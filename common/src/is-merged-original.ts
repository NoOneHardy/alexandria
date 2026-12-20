import type {Idea} from './idea-schema.ts'

export function isMergedOriginal({
  mergedIntoTitle
}: Pick<Idea, 'mergedIntoTitle'>): boolean {
  return mergedIntoTitle !== null
}
