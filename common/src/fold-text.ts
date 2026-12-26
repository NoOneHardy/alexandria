/**
 * How a text is compared with another. NFC first, so an umlaut typed as a letter
 * plus a combining mark matches the precomposed one; toLowerCase folds every
 * alphabet, not just A to Z.
 */
export function foldText(text: string): string {
  return text.normalize('NFC').toLowerCase()
}
