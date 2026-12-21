import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {Building} from '@alexandria/common/building-schema'

export function buildTestBuilding(
  ideaId: string,
  form: BuildingForm,
  x: number,
  z: number
): Building {
  return {
    ideaId,
    form,
    colourKey: 'software',
    position: {x, z},
    homeProblemId: null,
    title: ideaId,
    hoverDetails: 'Software · Spark'
  }
}
