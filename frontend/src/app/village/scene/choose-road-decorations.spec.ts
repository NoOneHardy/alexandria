import type {Building} from '@alexandria/common/building-schema'
import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {RoadStage} from '@alexandria/common/road-stage-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {chooseRoadDecorations} from './choose-road-decorations'

// Two Neighbourhoods and the Brickyard, with a corner at the centre.
const PATHS: PathSegment[] = [
  {from: {x: 18, z: 0}, to: {x: 0, z: 0}},
  {from: {x: 0, z: 18}, to: {x: 0, z: 0}},
  {from: {x: 0, z: 0}, to: {x: 0, z: -9}}
]

function decorate(roadStage: RoadStage, buildings: Building[] = []) {
  return chooseRoadDecorations({paths: PATHS, buildings, roadStage})
}

function fillNeighbourhoodAt(centre: VillagePosition): Building[] {
  const offsets = [-4.5, -1.5, 1.5, 4.5]
  return offsets.flatMap((x) =>
    offsets.map((z) =>
      buildTestBuilding('kettle', 'mansion', centre.x + x, centre.z + z)
    )
  )
}

describe('chooseRoadDecorations', () => {
  it.each(['dirt', 'gravel', 'small-road'] as const)(
    'leaves a %s bare',
    (roadStage) => {
      expect(decorate(roadStage)).toEqual([])
    }
  )

  it('puts street lamps and planters, but no trees, along a decorated road', () => {
    const kinds = new Set(decorate('decorated-road').map(({kind}) => kind))

    expect(kinds).toEqual(new Set(['street-lamp', 'planter']))
  })

  it.each([
    {ground: 'open ground', buildings: []},
    {
      ground: 'a full Neighbourhood',
      buildings: fillNeighbourhoodAt({x: 0, z: 0})
    }
  ])(
    'puts more decorations along a busy road than along a decorated one across $ground',
    ({buildings}) => {
      const toBrickyard: PathSegment[] = [
        {from: {x: 0, z: 0}, to: {x: 0, z: -9}}
      ]
      const countDecorations = (roadStage: RoadStage): number =>
        chooseRoadDecorations({paths: toBrickyard, buildings, roadStage}).length

      expect(countDecorations('decorated-road')).toBeGreaterThan(0)
      expect(countDecorations('busy-road')).toBeGreaterThan(
        countDecorations('decorated-road')
      )
    }
  )

  it('lines both sides of every busy road with trees', () => {
    const trees = decorate('busy-road').filter(({kind}) => kind === 'tree')
    const countTrees = (isInArea: (position: VillagePosition) => boolean) =>
      trees.filter(({position}) => isInArea(position)).length

    expect(countTrees(({x, z}) => x > 2 && z > 0)).toBeGreaterThan(2)
    expect(countTrees(({x, z}) => x > 2 && z < 0)).toBeGreaterThan(2)
    expect(countTrees(({x, z}) => z > 2 && x > 0)).toBeGreaterThan(2)
    expect(countTrees(({x, z}) => z > 2 && x < 0)).toBeGreaterThan(2)
    expect(countTrees(({x, z}) => z < -2 && x > 0)).toBeGreaterThan(1)
    expect(countTrees(({x, z}) => z < -2 && x < 0)).toBeGreaterThan(1)
  })

  it.each(['decorated-road', 'busy-road'] as const)(
    'keeps every %s clear for traffic, also where roads meet',
    (roadStage) => {
      const onRoad = decorate(roadStage).filter(
        ({position: {x, z}}) =>
          Math.abs(x) < 0.7 || (x > 0 && Math.abs(z) < 0.7)
      )

      expect(onRoad).toEqual([])
    }
  )

  // The roads meet at the centre. Half a road and the reach of a decoration
  // come to 1.2.
  it.each(['decorated-road', 'busy-road'] as const)(
    'keeps the decorations of a %s clear of the road that crosses it',
    (roadStage) => {
      const atCrossing = decorate(roadStage).filter(
        ({position: {x, z}}) => Math.max(Math.abs(x), Math.abs(z)) < 1.2
      )

      expect(atCrossing).toEqual([])
    }
  )

  it.each(['decorated-road', 'busy-road'] as const)(
    'keeps the decorations of a %s off the Plots of Buildings, but not off the ground between Neighbourhoods',
    (roadStage) => {
      const buildings = [
        ...fillNeighbourhoodAt({x: 0, z: 0}),
        ...fillNeighbourhoodAt({x: 18, z: 0})
      ]

      const decorations = decorate(roadStage, buildings)

      const onPlots = decorations.filter(({position}) =>
        buildings.some(
          (building) =>
            Math.abs(building.position.x - position.x) < 1.5 &&
            Math.abs(building.position.z - position.z) < 1.5
        )
      )
      expect(onPlots).toEqual([])
      expect(
        decorations.filter(({position: {x}}) => x > 6 && x < 12).length
      ).toBeGreaterThan(1)
    }
  )

  it('decorates the road beside an empty Plot, but not beside a Building', () => {
    const teapot = buildTestBuilding('teapot', 'hut', 4.5, 1.5)
    const listBesidePlot = (decorations: ReturnType<typeof decorate>) =>
      decorations.filter(
        ({position: {x, z}}) => x > 3 && x < 6 && z > 0 && z < 3
      )

    expect(listBesidePlot(decorate('busy-road'))).not.toEqual([])
    expect(listBesidePlot(decorate('busy-road', [teapot]))).toEqual([])
  })
})
