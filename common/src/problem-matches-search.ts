import type {Problem} from './problem-schema.ts'

// A stem this short would be found in too many other words.
const SHORTEST_STEM = 4

/**
 * Whether the Title and statement of a Problem together hold every word of
 * the search: in any order and form, with or without accents.
 */
export function problemMatchesSearch(
  {title, statement}: Pick<Problem, 'title' | 'statement'>,
  search: string
): boolean {
  const text = foldText(`${title} ${statement}`)
  return foldText(search)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => holdsWord(text, word))
}

// Lower case and without accents, which NFD splits off as combining marks.
function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function holdsWord(text: string, word: string): boolean {
  if (text.includes(word)) return true
  const stem = word.replace(
    /(?<=.{3})(ions?|ings?|edly|ed|ors?|ers?|ly|es|s)$/,
    ''
  )
  return stem.length >= SHORTEST_STEM && text.includes(stem)
}
