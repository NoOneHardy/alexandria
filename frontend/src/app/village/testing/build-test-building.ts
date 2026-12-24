import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {Building} from '@alexandria/common/building-schema'

export function buildTestBuilding(
  ideaId: string,
  form: BuildingForm,
  x: number,
  z: number,
  variationSeed = 0
): Building {
  return {
    ideaId,
    form,
    modelHash: null,
    shelved: false,
    colourKey: 'software',
    position: {x, z},
    variationSeed,
    homeProblemId: null,
    title: ideaId,
    hoverDetails: 'Software · Spark'
  }
}
