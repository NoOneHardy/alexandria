import {foldText} from './fold-text.ts'

export function textMatchesSearch(
  texts: (string | null)[],
  search: string | undefined
): boolean {
  const normalisedSearch = foldText(search?.trim() ?? '')
  if (normalisedSearch === '') return true
  return texts.some(
    (text) => text !== null && foldText(text).includes(normalisedSearch)
  )
}
