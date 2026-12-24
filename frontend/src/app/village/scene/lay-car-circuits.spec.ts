import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {layCarCircuits} from './lay-car-circuits'

// Three roads that meet at the centre.
const PATHS: PathSegment[] = [
  {from: {x: 18, z: 0}, to: {x: 0, z: 0}},
  {from: {x: 0, z: 18}, to: {x: 0, z: 0}},
  {from: {x: 0, z: 0}, to: {x: 0, z: -9}}
]
const ROAD_TO_BRICKYARD: PathSegment = {from: {x: 0, z: 0}, to: {x: 0, z: -9}}

function layCircuits(plan: Parameters<typeof buildTestPlan>[0]) {
  return layCarCircuits(buildTestPlan({roadStage: 'busy-road', ...plan}))
}

function samplePoints(
  circuits: ReturnType<typeof layCarCircuits>
): {at: Vector3; heading: Vector3}[] {
  return circuits.flatMap((circuit) =>
    Array.from({length: 400}, (_, index) => ({
      at: circuit.getPointAt(index / 400),
      heading: circuit.getTangentAt(index / 400)
    }))
  )
}

describe('layCarCircuits', () => {
  it.each(['dirt', 'gravel', 'small-road', 'decorated-road'] as const)(
    'leaves a %s without cars',
    (roadStage) => {
      expect(layCircuits({paths: PATHS, roadStage})).toEqual([])
    }
  )

  it('joins roads that meet into one circuit that comes back to its start', () => {
    const circuits = layCircuits({paths: PATHS})

    expect(circuits).toHaveLength(1)
    const [circuit] = circuits
    expect(
      circuit?.getPointAt(0).distanceTo(circuit.getPointAt(1))
    ).toBeCloseTo(0)
  })

  it('drives on the right along every road, in both directions', () => {
    const points = samplePoints(layCircuits({paths: PATHS}))
    const listSides = (
      isOnStretch: (at: Vector3) => boolean,
      readSide: (sample: {at: Vector3; heading: Vector3}) => string
    ) => new Set(points.filter(({at}) => isOnStretch(at)).map(readSide))

    // Heading towards +x, the right-hand side is +z.
    const alongX = listSides(
      ({x}) => x > 2 && x < 16,
      ({at, heading}) =>
        `${String(Math.sign(heading.x))}:${String(Math.sign(at.z))}`
    )
    expect(alongX).toEqual(new Set(['1:1', '-1:-1']))
    for (const isOnStretch of [
      ({z}: Vector3) => z > 2 && z < 16,
      ({z}: Vector3) => z < -2 && z > -7
    ]) {
      const alongZ = listSides(
        isOnStretch,
        ({at, heading}) =>
          `${String(Math.sign(heading.z))}:${String(Math.sign(at.x))}`
      )
      expect(alongZ).toEqual(new Set(['1:-1', '-1:1']))
    }
  })

  // Half a road is 0.7 wide, half a car 0.19.
  it('stays on the road, also where roads meet and where they end', () => {
    const points = samplePoints(layCircuits({paths: PATHS}))

    const offRoad = points.filter(({at: {x, z}}) => {
      const besideRoadAlongX = x > -0.51 && x < 18.51 && Math.abs(z) < 0.51
      const besideRoadAlongZ = z > -9.51 && z < 18.51 && Math.abs(x) < 0.51
      return !besideRoadAlongX && !besideRoadAlongZ
    })
    expect(offRoad).toEqual([])
  })

  it('keeps an even speed through every turn of a large Village', () => {
    const paths = Array.from({length: 15}, (_, index) => ({
      from: {x: (index + 1) * 18, z: 0},
      to: {x: index * 18, z: 0}
    })).flatMap((segment) => [
      segment,
      {from: {x: segment.from.x, z: 18}, to: segment.from}
    ])

    const [circuit] = layCircuits({paths})

    if (circuit === undefined) throw new Error('No circuit was laid')
    const step = 0.02
    const progressPerStep = step / circuit.getLength()
    const steps = Array.from(
      {length: Math.floor(1 / progressPerStep)},
      (_, index) =>
        circuit
          .getPointAt(index * progressPerStep)
          .distanceTo(circuit.getPointAt((index + 1) * progressPerStep))
    )
    expect(Math.max(...steps)).toBeLessThan(step * 1.1)
    expect(Math.min(...steps)).toBeGreaterThan(step * 0.9)
  })

  it('turns round before a Building that stands at the road and goes on behind it', () => {
    const kettle = buildTestBuilding('kettle', 'mansion', 1.5, -4.5)

    const circuits = layCircuits({
      paths: [ROAD_TO_BRICKYARD],
      buildings: [kettle]
    })

    expect(circuits).toHaveLength(2)
    const depths = samplePoints(circuits).map(({at: {z}}) => z)
    expect(depths.filter((z) => z < -3 && z > -6)).toEqual([])
    expect(depths.some((z) => z > -3)).toBe(true)
    expect(depths.some((z) => z < -6)).toBe(true)
  })

  it('passes a Building that leaves the road free', () => {
    const kettle = buildTestBuilding('kettle', 'mansion', 2.5, -4.5)

    expect(
      layCircuits({paths: [ROAD_TO_BRICKYARD], buildings: [kettle]})
    ).toHaveLength(1)
  })

  it('leaves out a stretch too short to turn round in', () => {
    const buildings = [
      buildTestBuilding('kettle', 'mansion', 1.5, -1.5),
      buildTestBuilding('teapot', 'mansion', 1.5, -4.5),
      buildTestBuilding('cup', 'mansion', 1.5, -6.5)
    ]

    expect(layCircuits({paths: [ROAD_TO_BRICKYARD], buildings})).toEqual([])
  })
})
