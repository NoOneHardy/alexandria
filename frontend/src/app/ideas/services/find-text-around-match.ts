import {foldText} from '@alexandria/common/fold-text'
import type {TextAroundMatch} from '../models/text-around-match'

const SHORTENED_FROM = 24
const KEPT_BEFORE_MATCH = 12

/** Brings what a search found in a long text to where a single line shows it. */
export function findTextAroundMatch(
  text: string,
  search: string
): TextAroundMatch {
  const normalised = text.normalize('NFC')
  const searched = foldText(search.trim())
  const folded = foldText(text)
  // A few letters get longer in lower case, which would move every place.
  const start =
    searched === '' || folded.length !== normalised.length
      ? -1
      : folded.indexOf(searched)
  if (start === -1) return {before: text, match: '', after: ''}
  const cut =
    start > SHORTENED_FROM
      ? normalised.lastIndexOf(' ', start - KEPT_BEFORE_MATCH) + 1
      : 0
  const end = start + searched.length
  return {
    before: `${cut > 0 ? '… ' : ''}${normalised.slice(cut, start)}`,
    match: normalised.slice(start, end),
    after: normalised.slice(end)
  }
}
