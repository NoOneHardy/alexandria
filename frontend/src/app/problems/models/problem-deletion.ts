import type {Signal} from '@angular/core'
import type {DeletionOutcome} from './deletion-outcome'
import type {ProblemStreet} from '../../shared/models/problem-street'

/** What the dialog that deletes a Problem is opened with. */
export interface ProblemDeletion {
  /** As it is by now: an Idea may be linked while the dialog is open. */
  street: Signal<ProblemStreet>
  /** Closes the dialog once the Problem is deleted. */
  deleteProblem: () => Promise<DeletionOutcome>
  /** Resolves to whether the Ideas that keep the Problem are loaded now. */
  loadLinkedIdeas: () => Promise<boolean>
}
