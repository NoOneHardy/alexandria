import {buildGltfOfVertices} from './build-gltf-of-vertices.ts'

export function buildGltfOfNodes(
  nodeCount: number,
  primitiveCount: number
): Record<string, unknown> {
  return {
    ...buildGltfOfVertices(1),
    meshes: [
      {primitives: Array(primitiveCount).fill({attributes: {POSITION: 0}})}
    ],
    scenes: [{nodes: Array.from({length: nodeCount}, (_, index) => index)}],
    nodes: Array(nodeCount).fill({mesh: 0})
  }
}
