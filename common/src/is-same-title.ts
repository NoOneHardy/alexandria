/**
 * Whether two Titles can't stand side by side. The database compares them the
 * same way: SQLite's `lower` knows only the letters A to Z, so "Äpfel" and
 * "äpfel" are two Titles.
 */
export function isSameTitle(title: string, other: string): boolean {
  return foldCase(title) === foldCase(other)
}

function foldCase(title: string): string {
  return title.trim().replaceAll(/[A-Z]/g, (letter) => letter.toLowerCase())
}
