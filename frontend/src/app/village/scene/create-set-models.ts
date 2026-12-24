import {Mesh, type Object3D} from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import type {ReadModelFile} from '../models/read-model-file'
import {fitToPlot} from './fit-to-plot'
import {parseModelFile} from './parse-model-file'

export function createSetModels(readModelFile: ReadModelFile) {
  const modelsByHash = new Map<string, Promise<Object3D | undefined>>()

  async function loadModel(modelHash: string): Promise<Object3D | undefined> {
    try {
      const model = fitToPlot(
        await parseModelFile(await readModelFile(modelHash))
      )
      model.traverse((part) => {
        if (!(part instanceof Mesh)) return
        part.castShadow = true
        part.receiveShadow = true
      })
      return model
    } catch {
      return undefined
    }
  }

  return {
    async load(modelHash: string): Promise<(() => Object3D) | undefined> {
      const loading = modelsByHash.get(modelHash) ?? loadModel(modelHash)
      modelsByHash.set(modelHash, loading)
      const model = await loading
      return model === undefined ? undefined : () => clone(model)
    }
  }
}
