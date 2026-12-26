import {quoteTitles} from './quote-titles'

/**
 * Names the new Problems that are saved, to end a sentence about their Idea.
 * Empty when there are none.
 */
export function describeAddedProblems(
  conjunction: 'and' | 'but',
  titles: readonly string[]
): string {
  if (titles.length === 0) return ''
  const verb = titles.length === 1 ? 'is' : 'are'
  return `, ${conjunction} ${quoteTitles(titles)} ${verb} added`
}
