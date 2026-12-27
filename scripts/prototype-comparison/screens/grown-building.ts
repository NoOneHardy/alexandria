import {buildVillageBuilding} from '../../../e2e/build-village-building.ts'

/** A Building the prototype shows too, with the same Problem. */
export const GROWN_BUILDING = buildVillageBuilding({
  ideaId: 'drip',
  title: 'Holiday Drip',
  form: 'construction-site',
  colourKey: 'physical-product',
  homeProblemId: 'plants'
})
