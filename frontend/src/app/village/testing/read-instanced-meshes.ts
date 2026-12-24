import {type Group, InstancedMesh} from 'three'

export function readInstancedMeshes({group}: {group: Group}): InstancedMesh[] {
  return group.children.filter(
    (child): child is InstancedMesh => child instanceof InstancedMesh
  )
}
