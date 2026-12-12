import type {Idea} from './idea-schema.ts'
import {textMatchesSearch} from './text-matches-search.ts'

export function ideaMatchesSearch(
  {
    title,
    coreStatement,
    firstStep
  }: Pick<Idea, 'title' | 'coreStatement' | 'firstStep'>,
  search: string | undefined
): boolean {
  return textMatchesSearch([title, coreStatement, firstStep], search)
}
