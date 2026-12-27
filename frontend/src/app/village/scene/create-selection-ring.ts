import {Mesh, MeshBasicMaterial, RingGeometry} from 'three'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import type {ReadColour} from '../models/read-colour'

// Around the Plot of a Building, just above the ground and its paths.
const INNER_RADIUS = 1.62
const OUTER_RADIUS = 1.82
const HEIGHT = 0.06

export function createSelectionRing(readColour: ReadColour) {
  const geometry = new RingGeometry(INNER_RADIUS, OUTER_RADIUS, 48).rotateX(
    -Math.PI / 2
  )
  const material = new MeshBasicMaterial({depthWrite: false})
  const mesh = new Mesh(geometry, material)
  mesh.position.y = HEIGHT
  mesh.visible = false
  return {
    mesh,
    lieAround(position: VillagePosition | undefined): void {
      mesh.visible = position !== undefined
      if (position === undefined) return
      mesh.position.x = position.x
      mesh.position.z = position.z
    },
    paint(): void {
      material.color = readColour('--alx-text')
    },
    dispose(): void {
      geometry.dispose()
      material.dispose()
    }
  }
}
