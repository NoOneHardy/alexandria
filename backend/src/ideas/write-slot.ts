export function writeSlot(text: string): string {
  return text
    .replaceAll(/[\r\n]+/g, ' ')
    .replaceAll(/[!-/:-@[-`{-~]/g, (punctuation) => `\\${punctuation}`)
}
