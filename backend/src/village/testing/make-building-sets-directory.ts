import {randomUUID} from 'node:crypto'
import {rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// Only names the directory: the app creates it with the first set.
export function makeBuildingSetsDirectory(): {path: string; remove(): void} {
  const path = join(tmpdir(), `alexandria-building-sets-${randomUUID()}`)
  return {
    path,
    remove() {
      rmSync(path, {recursive: true, force: true})
    }
  }
}
