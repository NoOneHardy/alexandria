import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {basename, join} from 'node:path'

// The content of every model file kept for the Idea, as base64 by its file
// name, one entry per set.
export function listStoredModels(
  buildingSetsPath: string,
  ideaId: string
): Record<string, string>[] {
  const ideaDirectory = join(buildingSetsPath, ideaId)
  if (!existsSync(ideaDirectory)) return []
  return readdirSync(ideaDirectory).map((setId) =>
    Object.fromEntries(
      readdirSync(join(ideaDirectory, setId)).map((file) => [
        basename(file, '.glb'),
        readFileSync(join(ideaDirectory, setId, file)).toString('base64')
      ])
    )
  )
}
