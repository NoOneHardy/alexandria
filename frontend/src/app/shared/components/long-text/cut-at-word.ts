export function cutAtWord(text: string, maxLength: number): string {
  const lastSpace = text.lastIndexOf(' ', maxLength)
  return `${text.slice(0, lastSpace > 0 ? lastSpace : maxLength)} …`
}
