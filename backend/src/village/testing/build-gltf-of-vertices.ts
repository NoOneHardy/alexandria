import {buildPositionAccessor} from './build-position-accessor.ts'

// Takes a few hundred bytes however many vertices it declares.
export function buildGltfOfVertices(
  vertexCount: number
): Record<string, unknown> {
  return {
    scenes: [{nodes: [0]}],
    nodes: [{mesh: 0}],
    meshes: [{primitives: [{attributes: {POSITION: 0}}]}],
    accessors: [buildPositionAccessor(vertexCount)]
  }
}
