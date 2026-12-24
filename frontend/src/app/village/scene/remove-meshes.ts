import type {Group, InstancedMesh} from 'three'

// Leaves the materials, which the next meshes use again.
export function removeMeshes(group: Group, meshes: InstancedMesh[]): void {
  group.remove(...meshes)
  for (const mesh of meshes) {
    mesh.geometry.dispose()
    mesh.dispose()
  }
}
