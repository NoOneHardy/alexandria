import type {Building} from '../common/src/building-schema.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

export function buildVillageBuilding(
  building: Partial<Building> = {}
): Building {
  return {
    ideaId: 'kettle',
    form: 'brick',
    modelHash: null,
    shelved: false,
    colourKey: 'software',
    position: {x: 0, z: 0},
    variationSeed: 0,
    homeProblemId: null,
    title: KETTLE_TITLE,
    hoverDetails: 'Software · Spark',
    ...building
  }
}
