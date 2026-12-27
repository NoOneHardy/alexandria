import {
  type RoadStage,
  roadStageSchema
} from '@alexandria/common/road-stage-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {
  Box3,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShadowMaterial,
  Vector3
} from 'three'
import type {ReadColour} from '../models/read-colour'
import {buildPath} from './build-path'
import {ROAD_WIDTHS} from './road-widths'

const GROUND_MARGIN = 4

export function createGround(readColour: ReadColour) {
  const group = new Group()
  // The ground itself is the page behind the canvas, so that it has no edge:
  // the scene only lays the shadows on it.
  const groundMaterial = new ShadowMaterial()
  const pathMaterial = new MeshLambertMaterial()
  let meshes: Mesh[] = []
  let roadStage: RoadStage = roadStageSchema.enum.dirt

  function clear(): void {
    group.remove(...meshes)
    for (const mesh of meshes) mesh.geometry.dispose()
    meshes = []
  }

  function paintPaths(): void {
    pathMaterial.color = readColour(`--alx-village-${roadStage}`)
  }

  return {
    group,
    // Every pixel of the ground costs a look at the shadows, so it reaches only
    // as far as the longest shadow falls. On a day when less of the Village
    // stands, it stays as large.
    lay(
      village: VillagePlan,
      longestShadow: number,
      shown: VillagePlan = village
    ): Box3 {
      clear()
      roadStage = shown.roadStage
      paintPaths()
      const bounds = measureGround(village)
      const size = bounds.getSize(new Vector3()).addScalar(longestShadow * 2)
      const ground = new Mesh(
        new PlaneGeometry(size.x, size.z).rotateX(-Math.PI / 2),
        groundMaterial
      )
      bounds.getCenter(ground.position).setY(0)
      const paths = shown.paths.map(
        (segment) =>
          new Mesh(buildPath(segment, ROAD_WIDTHS[roadStage]), pathMaterial)
      )
      meshes = [ground, ...paths]
      for (const mesh of meshes) mesh.receiveShadow = true
      group.add(...meshes)
      return bounds
    },
    paint(shadowOpacity: number): void {
      groundMaterial.opacity = shadowOpacity
      paintPaths()
    },
    dispose(): void {
      clear()
      groundMaterial.dispose()
      pathMaterial.dispose()
    }
  }
}

function measureGround({buildings, paths}: VillagePlan): Box3 {
  return new Box3()
    .setFromPoints(
      [
        {x: 0, z: 0},
        ...buildings.map(({position}) => position),
        ...paths.flatMap(({from, to}) => [from, to])
      ].map(({x, z}) => new Vector3(x, 0, z))
    )
    .expandByScalar(GROUND_MARGIN)
}
