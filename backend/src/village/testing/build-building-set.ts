import type {EncodedBuildingModels} from '@alexandria/common/encoded-building-models-schema'
import {buildGlb} from './build-glb.ts'

// Models with nothing to see, told apart by the name of their scene.
export function buildBuildingSet(name: string): EncodedBuildingModels {
  const encodeModel = (stage: string) =>
    buildGlb({gltf: {scenes: [{name: `${name}, ${stage}`}]}}).toString('base64')
  return {
    shaped: encodeModel('Shaped'),
    ready: encodeModel('Ready'),
    graduated: encodeModel('Graduated')
  }
}
