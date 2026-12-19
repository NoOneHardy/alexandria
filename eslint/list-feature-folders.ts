import {readdirSync} from 'node:fs'
import path from 'node:path'

// Read from disk, so that a new feature's boundary is checked from its first
// file on.
export function listFeatureFolders(
  root: string,
  otherFolders: string[]
): string[] {
  return readdirSync(path.join(import.meta.dirname, '..', root), {
    withFileTypes: true
  })
    .filter(
      (entry) => entry.isDirectory() && !otherFolders.includes(entry.name)
    )
    .map(({name}) => name)
}
