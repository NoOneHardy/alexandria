export function foldLineBreaks(text: string): string {
  return text.replaceAll(/[\r\n]+/g, ' ')
}
