import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {BuildingState} from '../../shared/models/building-state'

/** A stage of an Idea with the Building it has there. */
export interface GrowthStep {
  stage: string
  /** More than one while the Scale that decides between them is open. */
  forms: readonly BuildingForm[]
  state: BuildingState
  /** Says in words what the drawing shows, unless the stage says enough. */
  label?: string
  /** Where the work on a Graduated Idea continues, on a plate below. */
  address?: string
}
