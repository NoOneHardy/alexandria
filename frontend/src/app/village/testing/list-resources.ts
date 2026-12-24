import type {BufferGeometry, InstancedMesh, Material} from 'three'

export function listResources(
  meshes: InstancedMesh[]
): (InstancedMesh | BufferGeometry | Material)[] {
  return meshes.flatMap((mesh) => [
    mesh,
    mesh.geometry,
    ...[mesh.material].flat()
  ])
}
