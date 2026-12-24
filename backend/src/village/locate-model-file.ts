import {join} from 'node:path'
import type {BuildingModels} from './models/building-models.ts'

export function locateModelFile(
  setDirectory: string,
  stage: keyof BuildingModels
): string {
  return join(setDirectory, `${stage}.glb`)
}
