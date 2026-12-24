import {
  Bone,
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Texture
} from 'three'
import {describe, expect, it, vi} from 'vitest'
import {recordDisposals} from '../testing/record-disposals'
import {disposeModel} from './dispose-model'

describe('disposeModel', () => {
  it('disposes of geometries, materials, textures, instances and skeletons', () => {
    const texture = new Texture()
    const normalMap = new Texture()
    const material = new MeshStandardMaterial({map: texture, normalMap})
    const geometry = new BoxGeometry()
    const instances = new InstancedMesh(geometry, material, 2)
    const skinned = new SkinnedMesh(geometry, material)
    skinned.bind(new Skeleton([new Bone()]))
    const disposeSkeleton = vi.spyOn(skinned.skeleton, 'dispose')
    const resources = [texture, normalMap, material, geometry, instances]
    const disposed = recordDisposals(resources)

    disposeModel(
      new Group().add(new Mesh(geometry, material), instances, skinned)
    )

    expect(disposed).toEqual(new Set(resources))
    expect(disposeSkeleton).toHaveBeenCalled()
  })
})
