// NFC first, so an umlaut typed as a letter plus a combining mark matches the
// precomposed one; toLowerCase folds every alphabet, not just A to Z.
function normalise(text: string): string {
  return text.normalize('NFC').toLowerCase()
}

export function textMatchesSearch(
  texts: (string | null)[],
  search: string | undefined
): boolean {
  const normalisedSearch = normalise(search?.trim() ?? '')
  if (normalisedSearch === '') return true
  return texts.some(
    (text) => text !== null && normalise(text).includes(normalisedSearch)
  )
}
