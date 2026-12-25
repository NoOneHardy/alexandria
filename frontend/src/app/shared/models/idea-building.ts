import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {BuildingState} from './building-state'

export interface IdeaBuilding {
  form: BuildingForm
  ideaType: IdeaType
  state: BuildingState
  label: string
}
