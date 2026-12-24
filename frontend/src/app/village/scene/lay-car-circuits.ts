import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {CubicBezierCurve3, CurvePath, LineCurve3, Vector3} from 'three'
import type {RoadPlan} from '../models/road-plan'
import {findClearStretches} from './find-clear-stretches'
import {ROAD_WIDTHS} from './road-widths'

const DISTANCE_FROM_MIDDLE = 0.32
// How far before the end of a stretch a car starts to turn.
const TURN_LENGTH = 0.7
const SHORTEST_STRETCH = 2
// Bends the curve between two lanes at a right angle into a quarter circle.
const TURN_ROUNDNESS = 0.39
// three.js measures a whole circuit at 200 points unless told otherwise, too few
// for a long one: its cars would speed through the turns.
const MEASURES_PER_UNIT = 10

interface Lane {
  from: VillagePosition
  to: VillagePosition
  heading: Vector3
  start: Vector3
  end: Vector3
}

// Cars drive on the right and take the rightmost road wherever roads meet, so
// their circuits use every road in both directions and never cross.
export function layCarCircuits({
  paths,
  buildings,
  roadStage
}: RoadPlan): CurvePath<Vector3>[] {
  if (roadStage !== 'busy-road') return []
  const lanes = paths
    .flatMap((segment) =>
      findClearStretches(
        segment,
        buildings,
        ROAD_WIDTHS[roadStage],
        SHORTEST_STRETCH
      )
    )
    .flatMap(({from, to}) => [
      createLane({from, to}),
      createLane({from: to, to: from})
    ])

  const circuits: CurvePath<Vector3>[] = []
  const lanesLeft = new Set(lanes)
  for (const firstLane of lanes) {
    if (!lanesLeft.has(firstLane)) continue
    const circuit = new CurvePath<Vector3>()
    let lane = firstLane
    do {
      lanesLeft.delete(lane)
      const nextLane = chooseNextLane(lane, lanes)
      circuit.add(new LineCurve3(lane.start, lane.end))
      circuit.add(buildTurn(lane, nextLane))
      lane = nextLane
    } while (lane !== firstLane)
    circuit.arcLengthDivisions = Math.ceil(
      circuit.getLength() * MEASURES_PER_UNIT
    )
    circuits.push(circuit)
  }
  return circuits
}

function createLane({from, to}: PathSegment): Lane {
  const heading = new Vector3(to.x - from.x, 0, to.z - from.z).normalize()
  const toTheRight = new Vector3(-heading.z, 0, heading.x).multiplyScalar(
    DISTANCE_FROM_MIDDLE
  )
  return {
    from,
    to,
    heading,
    start: new Vector3(from.x, 0, from.z)
      .addScaledVector(heading, TURN_LENGTH)
      .add(toTheRight),
    end: new Vector3(to.x, 0, to.z)
      .addScaledVector(heading, -TURN_LENGTH)
      .add(toTheRight)
  }
}

function chooseNextLane(lane: Lane, lanes: Lane[]): Lane {
  return lanes
    .filter(({from}) => from.x === lane.to.x && from.z === lane.to.z)
    .reduce((rightmost, candidate) =>
      measureTurn(lane, candidate) < measureTurn(lane, rightmost)
        ? candidate
        : rightmost
    )
}

// From just above 0 for the sharpest turn to the right up to a full circle for
// turning round.
function measureTurn(lane: Lane, nextLane: Lane): number {
  const back = Math.atan2(-lane.heading.z, -lane.heading.x)
  const next = Math.atan2(nextLane.heading.z, nextLane.heading.x)
  const turn = (back - next + 4 * Math.PI) % (2 * Math.PI)
  return turn === 0 ? 2 * Math.PI : turn
}

function buildTurn(lane: Lane, nextLane: Lane): CubicBezierCurve3 {
  const reach = lane.end.distanceTo(nextLane.start) * TURN_ROUNDNESS
  return new CubicBezierCurve3(
    lane.end,
    lane.end.clone().addScaledVector(lane.heading, reach),
    nextLane.start.clone().addScaledVector(nextLane.heading, -reach),
    nextLane.start
  )
}
