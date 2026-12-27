import type {Idea} from '@alexandria/common/idea-schema'

/** The stage an Idea reached with one Contribution, which gave its Building a new form. */
export interface BuildingStep extends Pick<Idea, 'stage' | 'shelvedFrom'> {
  isArrival: boolean
  /** Null when the Contribution has no date. */
  createdAt: string | null
}
