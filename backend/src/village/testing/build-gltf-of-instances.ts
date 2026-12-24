import {buildPositionAccessor} from './build-position-accessor.ts'
import {buildGltfOfVertices} from './build-gltf-of-vertices.ts'

export function buildGltfOfInstances(
  instanceCount: number,
  primitiveCount = 1
): Record<string, unknown> {
  return {
    ...buildGltfOfVertices(1),
    accessors: [
      buildPositionAccessor(1),
      {componentType: 5126, count: instanceCount, type: 'VEC3'}
    ],
    meshes: [
      {primitives: Array(primitiveCount).fill({attributes: {POSITION: 0}})}
    ],
    nodes: [
      {
        mesh: 0,
        extensions: {EXT_mesh_gpu_instancing: {attributes: {TRANSLATION: 1}}}
      }
    ],
    extensionsUsed: ['EXT_mesh_gpu_instancing']
  }
}
