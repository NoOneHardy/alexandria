/**
 * The form of a Title that decides whether it is taken. The database's unique
 * indexes store it, so a change here needs a migration that rebuilds them.
 */
export function foldTitle(title: string): string {
  return title.trim().normalize('NFC').toLowerCase()
}
