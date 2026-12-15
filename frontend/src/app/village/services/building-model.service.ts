import {Injectable} from '@angular/core'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Shape,
  Vector2
} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {BuildingModel} from '../models/building-model'
import type {MaterialSlot} from '../models/material-slot'

type Part = [MaterialSlot, BufferGeometry]

const FRONT = 0
const RIGHT = Math.PI / 2
const BACK = Math.PI
const LEFT = -Math.PI / 2

// Builds a Building from three.js primitives and merges its parts into one
// geometry per material, so the scene draws each form in a few instanced
// meshes however detailed the form is. Forms face +z and stand on y = 0
// within a 3 × 3 plot.
@Injectable({providedIn: 'root'})
export class BuildingModelService {
  private readonly builders: Record<BuildingForm, () => Part[]> = {
    brick: buildBrick,
    'construction-site': buildConstructionSite,
    hut: buildHut,
    house: buildHouse,
    mansion: buildMansion,
    supermarket: buildSupermarket,
    skyscraper: buildSkyscraper,
    'tower-complex': buildTowerComplex,
    scenery: buildScenery
  }

  buildModel(form: BuildingForm): BuildingModel {
    const geometriesBySlot = new Map<MaterialSlot, BufferGeometry[]>()
    for (const [slot, geometry] of this.builders[form]()) {
      const flat = geometry.index === null ? geometry : geometry.toNonIndexed()
      flat.deleteAttribute('uv')
      if (flat !== geometry) geometry.dispose()
      geometriesBySlot.set(slot, [...(geometriesBySlot.get(slot) ?? []), flat])
    }
    return new Map(
      [...geometriesBySlot].map(([slot, geometries]) => {
        const merged = mergeGeometries(geometries)
        for (const geometry of geometries) geometry.dispose()
        return [slot, merged]
      })
    )
  }
}

function block(
  width: number,
  height: number,
  depth: number,
  x = 0,
  y = 0,
  z = 0
): BufferGeometry {
  return new BoxGeometry(width, height, depth).translate(x, y + height / 2, z)
}

function pillar(
  radius: number,
  height: number,
  x: number,
  y: number,
  z: number,
  sides = 8
): BufferGeometry {
  return new CylinderGeometry(radius, radius, height, sides).translate(
    x,
    y + height / 2,
    z
  )
}

// A triangular prism with its ridge along x, or along z when turned.
function gableRoof(
  span: number,
  height: number,
  length: number,
  x: number,
  y: number,
  z: number,
  angle = RIGHT
): BufferGeometry {
  const profile = new Shape([
    new Vector2(-span / 2, 0),
    new Vector2(span / 2, 0),
    new Vector2(0, height)
  ])
  return new ExtrudeGeometry(profile, {depth: length, bevelEnabled: false})
    .translate(0, 0, -length / 2)
    .rotateY(angle)
    .translate(x, y, z)
}

function hipRoof(
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number
): BufferGeometry {
  return new ConeGeometry(Math.SQRT1_2, height, 4)
    .rotateY(Math.PI / 4)
    .scale(width, 1, depth)
    .translate(x, y + height / 2, z)
}

function turn(
  parts: Part[],
  angle: number,
  x: number,
  y: number,
  z: number
): Part[] {
  return parts.map(([slot, geometry]) => [
    slot,
    geometry.rotateY(angle).translate(x, y, z)
  ])
}

// A framed window with a sill, its glass facing +z from z = 0.
function framedWindow(width: number, height: number): Part[] {
  return [
    ['trim', block(width + 0.08, height + 0.08, 0.04, 0, -0.04, 0.02)],
    ['glass', block(width, height, 0.06, 0, 0, 0.03)],
    ['trim', block(width + 0.14, 0.05, 0.1, 0, -0.07, 0.05)]
  ]
}

function windowOn(
  angle: number,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number
): Part[] {
  return turn(framedWindow(width, height), angle, x, y, z)
}

function door(width: number, height: number): Part[] {
  return [
    ['trim', block(width + 0.1, height + 0.05, 0.04, 0, 0, 0.02)],
    ['wood', block(width, height, 0.07, 0, 0, 0.035)],
    ['trim', block(0.05, 0.05, 0.04, width * 0.3, height * 0.45, 0.08)]
  ]
}

function doorOn(
  angle: number,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number
): Part[] {
  return turn(door(width, height), angle, x, y, z)
}

// Ribbon windows around a tower, as glass bands a little proud of its walls.
function glassBands(
  width: number,
  depth: number,
  from: number,
  to: number,
  storey: number,
  x: number,
  z: number
): Part[] {
  const bands: Part[] = []
  for (let y = from + storey * 0.35; y + storey * 0.4 <= to; y += storey) {
    bands.push([
      'glass',
      block(width + 0.04, storey * 0.4, depth + 0.04, x, y, z)
    ])
  }
  return bands
}

// A log of a woodpile against a wall, lying along z.
function log(x: number, y: number): BufferGeometry {
  return new CylinderGeometry(0.07, 0.07, 0.6, 7)
    .rotateX(Math.PI / 2)
    .translate(x, y + 0.1, 0.05)
}

function tree(
  x: number,
  z: number,
  height: number,
  crown: MaterialSlot
): Part[] {
  return [
    ['wood', pillar(0.06, height * 0.45, x, 0, z, 6)],
    [
      crown,
      new IcosahedronGeometry(height * 0.32).translate(x, height * 0.66, z)
    ]
  ]
}

function buildBrick(): Part[] {
  return [
    ['wood', block(1.3, 0.12, 0.9)],
    ['wood', block(1.3, 0.06, 0.12, 0, 0.12, -0.36)],
    ['wood', block(1.3, 0.06, 0.12, 0, 0.12, 0.36)],
    ['body', block(0.58, 0.26, 0.78, -0.31, 0.18)],
    ['body', block(0.58, 0.26, 0.78, 0.31, 0.18)],
    ['body', block(0.78, 0.26, 0.58).rotateY(0.25).translate(0.05, 0.44, 0)]
  ]
}

function buildConstructionSite(): Part[] {
  const parts: Part[] = [
    ['stone', block(2.6, 0.14, 2.2)],
    ['body', block(2.1, 1.1, 0.18, 0, 0.14, -0.8)],
    ['body', block(0.18, 0.7, 1.4, -0.96, 0.14, -0.01)],
    ['body', block(0.18, 0.4, 0.8, 0.96, 0.14, -0.31)],
    ['body', block(0.7, 0.35, 0.18, -0.6, 0.14, 0.6)]
  ]
  for (const x of [-0.95, -0.3, 0.35, 1]) {
    parts.push(['wood', block(0.05, 1.7, 0.05, x, 0.14, -0.55)])
  }
  for (const y of [0.8, 1.5]) {
    parts.push(['wood', block(2.1, 0.05, 0.26, 0.02, y, -0.55)])
  }

  const mastX = 1.05
  const mastZ = -1.05
  const mastTop = 3.6
  parts.push(
    ['stone', block(0.45, 0.25, 0.45, mastX, 0.14, mastZ)],
    ['roof', block(0.14, mastTop - 0.39, 0.14, mastX, 0.39, mastZ)],
    ['roof', block(0.32, 0.3, 0.3, mastX, mastTop - 0.1, mastZ)],
    ['roof', block(2.4, 0.1, 0.1, mastX - 1.05, mastTop + 0.05, mastZ)],
    ['stone', block(0.3, 0.25, 0.22, mastX + 0.12, mastTop - 0.1, mastZ)],
    [
      'roof',
      new ConeGeometry(0.1, 0.5, 4).translate(mastX, mastTop + 0.45, mastZ)
    ],
    ['trim', block(0.015, 1.4, 0.015, -0.9, mastTop - 1.35, mastZ)],
    ['stone', block(0.12, 0.12, 0.12, -0.9, mastTop - 1.47, mastZ)]
  )

  for (const y of [0.14, 0.24, 0.34]) {
    parts.push(['wood', block(0.8, 0.1, 0.32, 0.6, y, 0.95)])
  }
  for (const [x, y] of [
    [-0.57, 0.14],
    [-0.33, 0.14],
    [-0.45, 0.3]
  ] as const) {
    parts.push(['body', block(0.22, 0.16, 0.34, x, y, 1.0)])
  }
  parts.push(['stone', block(0.4, 0.2, 0.3, -0.1, 0.14, 0.25)])
  return parts
}

function buildHut(): Part[] {
  return [
    ['stone', block(1.6, 0.1, 1.4)],
    ['body', block(1.3, 0.85, 1.1, 0, 0.1)],
    ['wood', block(0.08, 0.85, 0.08, -0.62, 0.1, 0.52)],
    ['wood', block(0.08, 0.85, 0.08, 0.62, 0.1, 0.52)],
    ['roof', gableRoof(1.6, 0.6, 1.5, 0, 0.95, 0)],
    ['stone', pillar(0.07, 0.6, 0.35, 1.05, -0.25, 6)],
    ['stone', pillar(0.1, 0.06, 0.35, 1.65, -0.25, 6)],
    ...doorOn(FRONT, 0.32, 0.58, -0.25, 0.1, 0.55),
    ...windowOn(FRONT, 0.28, 0.26, 0.3, 0.45, 0.55),
    ...windowOn(RIGHT, 0.28, 0.26, 0.65, 0.45, 0),
    ...[-0.74, -0.88, -1.02].map((x): Part => ['wood', log(x, 0.07)]),
    ...[-0.81, -0.95].map((x): Part => ['wood', log(x, 0.2)]),
    ['stone', block(0.36, 0.05, 0.25, -0.25, 0, 0.75)]
  ]
}

function buildHouse(): Part[] {
  const parts: Part[] = [
    ['stone', block(2.2, 0.14, 1.9)],
    ['body', block(1.9, 1.6, 1.5, 0, 0.14)],
    ['trim', block(1.96, 0.08, 1.56, 0, 0.9)],
    ['roof', gableRoof(1.95, 0.85, 2.15, 0, 1.74, 0)],
    ['stone', block(0.28, 1.0, 0.28, 0.55, 2.0, -0.35)],
    ['stone', block(0.34, 0.08, 0.34, 0.55, 3.0, -0.35)],
    ...doorOn(FRONT, 0.38, 0.66, 0, 0.14, 0.75),
    ['roof', block(0.7, 0.06, 0.35, 0, 0.92, 0.92)],
    ['stone', block(0.6, 0.07, 0.3, 0, 0, 0.98)],
    ...windowOn(FRONT, 0.34, 0.36, -0.58, 0.45, 0.75),
    ...windowOn(FRONT, 0.34, 0.36, 0.58, 0.45, 0.75),
    ...windowOn(FRONT, 0.3, 0.34, -0.58, 1.2, 0.75),
    ...windowOn(FRONT, 0.3, 0.34, 0, 1.2, 0.75),
    ...windowOn(FRONT, 0.3, 0.34, 0.58, 1.2, 0.75),
    ...windowOn(BACK, 0.34, 0.36, 0, 0.45, -0.75)
  ]
  for (const angle of [LEFT, RIGHT]) {
    const x = angle === RIGHT ? 0.95 : -0.95
    parts.push(
      ...windowOn(angle, 0.3, 0.34, x, 0.45, 0),
      ...windowOn(angle, 0.3, 0.34, x, 1.2, 0)
    )
  }
  for (const x of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) {
    parts.push(['wood', block(0.06, 0.3, 0.06, x, 0, 1.27)])
  }
  parts.push(
    ['wood', block(0.66, 0.04, 0.04, -0.6, 0.2, 1.27)],
    ['wood', block(0.66, 0.04, 0.04, 0.6, 0.2, 1.27)],
    ['foliage', block(0.5, 0.3, 0.25, -0.62, 0.14, 1.0)],
    ['foliage', block(0.5, 0.3, 0.25, 0.62, 0.14, 1.0)]
  )
  return parts
}

function buildMansion(): Part[] {
  const parts: Part[] = [
    ['stone', block(2.9, 0.16, 2.5, 0, 0, -0.15)],
    ['body', block(1.3, 2.3, 1.7, 0, 0.16, -0.3)],
    ['body', block(0.78, 1.7, 1.4, -1.0, 0.16, -0.35)],
    ['body', block(0.78, 1.7, 1.4, 1.0, 0.16, -0.35)],
    ['trim', block(1.36, 0.1, 1.76, 0, 2.46, -0.3)],
    ['trim', block(2.86, 0.08, 1.46, 0, 1.06, -0.35)],
    ['roof', hipRoof(1.6, 1.0, 2.0, 0, 2.56, -0.3)],
    ['roof', hipRoof(0.92, 0.7, 1.6, -1.0, 1.86, -0.35)],
    ['roof', hipRoof(0.92, 0.7, 1.6, 1.0, 1.86, -0.35)],
    ['stone', block(0.24, 0.7, 0.24, -0.4, 2.9, -0.75)],
    ['stone', block(0.24, 0.7, 0.24, 0.4, 2.9, -0.75)],
    ['trim', block(1.3, 0.1, 0.62, 0, 1.1, 0.86)],
    ['trim', gableRoof(1.3, 0.34, 0.62, 0, 1.2, 0.86, FRONT)],
    ['stone', block(1.4, 0.08, 0.8, 0, 0.16, 0.9)],
    ['stone', block(1.0, 0.08, 0.2, 0, 0.08, 1.36)],
    ...doorOn(FRONT, 0.4, 0.8, 0, 0.24, 0.55)
  ]
  for (const x of [-0.55, -0.2, 0.2, 0.55]) {
    parts.push(['trim', pillar(0.06, 0.86, x, 0.24, 1.12, 10)])
  }
  for (const x of [-0.4, 0.4]) {
    parts.push(...windowOn(FRONT, 0.26, 0.42, x, 1.72, 0.55))
  }
  parts.push(...windowOn(FRONT, 0.3, 0.42, 0, 1.72, 0.55))
  for (const x of [-1.0, 1.0]) {
    parts.push(
      ...windowOn(FRONT, 0.32, 0.44, x, 0.48, 0.35),
      ...windowOn(FRONT, 0.32, 0.4, x, 1.3, 0.35)
    )
  }
  for (const [angle, x] of [
    [LEFT, -1.39],
    [RIGHT, 1.39]
  ] as const) {
    parts.push(
      ...windowOn(angle, 0.3, 0.42, x, 0.48, -0.35),
      ...windowOn(angle, 0.3, 0.4, x, 1.3, -0.35)
    )
  }
  parts.push(
    ['foliage', block(0.7, 0.32, 0.26, -1.0, 0.16, 0.7)],
    ['foliage', block(0.7, 0.32, 0.26, 1.0, 0.16, 0.7)],
    ...tree(-1.15, 1.15, 0.9, 'foliage'),
    ...tree(1.15, 1.15, 0.9, 'foliage')
  )
  return parts
}

function buildSupermarket(): Part[] {
  const parts: Part[] = [
    ['stone', block(2.95, 0.05, 2.7, 0, 0, 0.05)],
    ['body', block(2.7, 1.15, 1.6, 0, 0.05, -0.5)],
    ['trim', block(2.8, 0.14, 1.7, 0, 1.2, -0.5)],
    ['stone', block(0.6, 0.3, 0.45, -0.7, 1.34, -0.75)],
    ['stone', block(0.45, 0.22, 0.4, 0.55, 1.34, -0.65)],
    ['stone', pillar(0.12, 0.14, 0.55, 1.56, -0.65, 8)],
    ['glass', block(2.1, 0.62, 0.06, -0.1, 0.1, 0.31)],
    ['glass', block(0.5, 0.7, 0.08, 0.95, 0.05, 0.32)],
    ['roof', block(2.7, 0.07, 0.42, 0, 0.8, 0.5)],
    ['trim', block(1.4, 0.36, 0.08, -0.2, 0.86, 0.36)],
    ['body', block(1.0, 0.14, 0.1, -0.2, 0.97, 0.38)],
    ['stone', block(1.4, 0.05, 0.05, 0, 0.05, 0.6)]
  ]
  for (const x of [-1.15, -0.62, -0.1, 0.42]) {
    parts.push(['trim', block(0.05, 0.62, 0.08, x, 0.1, 0.32)])
  }
  for (const x of [-1.3, 1.3]) {
    parts.push(['trim', block(0.06, 0.75, 0.06, x, 0.05, 0.68)])
  }
  for (const x of [-1.25, 1.25]) {
    parts.push(
      ['stone', pillar(0.03, 1.0, x, 0.05, 1.25, 6)],
      ['trim', block(0.24, 0.06, 0.1, x, 1.03, 1.2)]
    )
  }
  for (const x of [-0.8, -0.3, 0.2, 0.7]) {
    parts.push(['trim', block(0.04, 0.01, 0.6, x, 0.05, 1.05)])
  }
  parts.push(
    ['body', block(0.38, 0.26, 0.58, -0.55, 0.06, 1.05)],
    ['glass', block(0.3, 0.12, 0.3, -0.55, 0.32, 1.02)],
    ['wood', block(0.2, 0.18, 0.28, 0.45, 0.06, 0.86)],
    ['stone', block(0.2, 0.04, 0.28, 0.45, 0.24, 0.86)]
  )
  return parts
}

function buildSkyscraper(): Part[] {
  const towerTop = 5.2
  const parts: Part[] = [
    ['stone', block(2.5, 0.08, 2.5)],
    ['glass', block(1.7, 0.6, 1.7, 0, 0.08)],
    ['trim', block(1.95, 0.1, 1.95, 0, 0.68)],
    ['body', block(1.45, towerTop - 0.78, 1.45, 0, 0.78)],
    ...glassBands(1.45, 1.45, 0.78, towerTop, 0.5, 0, 0),
    ['trim', block(1.6, 0.1, 1.6, 0, towerTop)],
    ['body', block(1.0, 0.9, 1.0, 0, towerTop + 0.1)],
    ...glassBands(1.0, 1.0, towerTop + 0.1, towerTop + 1.0, 0.45, 0, 0),
    ['trim', block(1.12, 0.1, 1.12, 0, towerTop + 1.0)],
    ['stone', block(0.4, 0.3, 0.4, 0, towerTop + 1.1)],
    ['stone', pillar(0.03, 1.0, 0, towerTop + 1.4, 0, 6)]
  ]
  for (const [x, z] of [
    [-0.84, 0.84],
    [0.84, 0.84],
    [-0.84, -0.84],
    [0.84, -0.84]
  ] as const) {
    parts.push(['trim', block(0.1, 0.6, 0.1, x, 0.08, z)])
  }
  for (const y of [1.78, 2.78, 3.78]) {
    parts.push(['trim', block(1.7, 0.06, 0.3, 0, y, 0.85)])
    parts.push(['glass', block(1.7, 0.18, 0.02, 0, y + 0.06, 0.99)])
  }
  parts.push(
    ['trim', block(0.9, 0.08, 0.5, 0, 0.6, 1.0)],
    ...tree(-1.0, 1.0, 0.7, 'foliage'),
    ...tree(1.0, 1.0, 0.7, 'foliage')
  )
  return parts
}

function buildTower(
  x: number,
  z: number,
  base: number,
  top: number,
  width: number,
  storey: number
): Part[] {
  return [
    ['body', block(width, top - base, width, x, base, z)],
    ...glassBands(width, width, base, top, storey, x, z),
    ['trim', block(width + 0.1, 0.1, width + 0.1, x, top, z)]
  ]
}

function buildTowerComplex(): Part[] {
  const podium = 0.75
  return [
    ['stone', block(2.95, 0.08, 2.95)],
    ['body', block(2.6, podium - 0.08, 2.4, 0, 0.08, -0.15)],
    ['glass', block(2.64, 0.34, 2.44, 0, 0.22, -0.15)],
    ['trim', block(2.7, 0.08, 2.5, 0, podium, -0.15)],
    ...buildTower(-0.6, -0.6, podium, 7.4, 1.0, 0.5),
    ['body', block(0.7, 0.8, 0.7, -0.6, 7.5, -0.6)],
    ...glassBands(0.7, 0.7, 7.5, 8.3, 0.4, -0.6, -0.6),
    ['trim', block(0.8, 0.08, 0.8, -0.6, 8.3, -0.6)],
    [
      'stone',
      new ConeGeometry(0.2, 0.6, 4)
        .rotateY(Math.PI / 4)
        .translate(-0.6, 8.68, -0.6)
    ],
    ['stone', pillar(0.025, 1.0, -0.6, 8.98, -0.6, 6)],
    ...buildTower(0.7, -0.55, podium, 5.6, 0.9, 0.5),
    ['body', block(0.6, 0.6, 0.6, 0.7, 5.7, -0.55)],
    ['trim', block(0.7, 0.08, 0.7, 0.7, 6.3, -0.55)],
    ...buildTower(0.55, 0.6, podium, 3.6, 0.8, 0.5),
    ['stone', block(0.4, 0.25, 0.4, 0.55, 3.7, 0.6)],
    ['glass', block(0.36, 0.36, 0.5, 0.05, 4.2, -0.58)],
    ['trim', block(0.4, 0.06, 0.54, 0.05, 4.14, -0.58)],
    ['glass', block(0.36, 0.3, 0.5, 0.05, 2.6, -0.58)],
    ['trim', block(0.4, 0.06, 0.54, 0.05, 2.54, -0.58)],
    ['foliage', block(0.9, 0.12, 0.8, -0.65, podium + 0.08, 0.6)],
    ...turn(tree(-0.85, 0.45, 0.7, 'foliage'), 0, 0, podium + 0.2, 0),
    ...turn(tree(-0.4, 0.8, 0.6, 'foliage'), 0, 0, podium + 0.2, 0),
    ...doorOn(FRONT, 0.6, 0.5, -0.6, 0.08, 1.05),
    ['trim', block(1.0, 0.06, 0.4, -0.6, 0.62, 1.2)],
    ...tree(1.2, 1.2, 0.7, 'foliage'),
    ...tree(-1.2, 1.2, 0.7, 'foliage')
  ]
}

function buildScenery(): Part[] {
  return [
    [
      'foliage',
      new CylinderGeometry(1.25, 1.3, 0.06, 12).translate(0, 0.03, 0)
    ],
    ...tree(-0.45, -0.35, 1.5, 'body'),
    ...tree(0.5, -0.1, 1.15, 'body'),
    ...tree(-0.1, 0.6, 0.9, 'body'),
    ...turn(
      [
        ['wood', block(0.6, 0.05, 0.2, 0, 0.22, 0)],
        ['wood', block(0.6, 0.18, 0.04, 0, 0.27, -0.1)],
        ['wood', block(0.05, 0.22, 0.16, -0.25)],
        ['wood', block(0.05, 0.22, 0.16, 0.25)]
      ],
      -0.4,
      0.55,
      0.06,
      0.65
    ),
    ['stone', new DodecahedronGeometry(0.16).translate(-0.75, 0.16, 0.35)],
    ['stone', new DodecahedronGeometry(0.1).translate(-0.58, 0.1, 0.5)],
    ['stone', new DodecahedronGeometry(0.12).translate(0.85, 0.12, -0.65)]
  ]
}
