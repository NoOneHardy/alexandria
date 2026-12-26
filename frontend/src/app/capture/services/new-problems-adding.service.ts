import {inject, Injectable} from '@angular/core'
import type {LostProblem} from '@alexandria/common/lost-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {ProblemAdding} from '../../shared/models/problem-adding'
import {ProblemAddingService} from '../../shared/services/problem-adding.service'
import type {NewProblemsOutcome} from '../models/new-problems-outcome'
import {CaptureDraftService} from './capture-draft.service'

/**
 * Adds the new Problems of one capture form before its Idea is captured, and
 * never twice. Each form provides its own.
 */
@Injectable()
export class NewProblemsAddingService {
  private readonly additions = inject(ProblemAddingService)
  private readonly drafts = inject(CaptureDraftService)
  // By the ID of each Problem's place in the form.
  private readonly additionsByPlace = new Map<string, ProblemAdding>()

  /**
   * Adds one after the other and links what is saved, so that another try goes
   * on with those that are missing. Throws when one wasn't added, or when that
   * can't be found out.
   */
  async addAll(): Promise<NewProblemsOutcome> {
    for (const problem of this.drafts.newProblems()) {
      const {id, title, statement} = problem
      const outcome = await this.findAdding(id).add({title, statement})
      if (outcome.status === 'title-taken') {
        return {
          status: outcome.status,
          refused: problem,
          holderId: outcome.holderId
        }
      }
      if (outcome.status === 'added-before-change') {
        return {
          status: outcome.status,
          changed: problem,
          added: outcome.problem
        }
      }
      this.drafts.replaceWithAdded(id, outcome.problem)
    }
    return {status: 'added'}
  }

  /** Whether a lost try of this form saved the Problem, so that no one else did. */
  isFromLostTry(problem: Problem): boolean {
    return this.drafts
      .newProblems()
      .some(({id}) => this.additionsByPlace.get(id)?.isFromLostTry(problem))
  }

  /** The new Problems of the form of which nobody knows whether they are saved. */
  listLost(): LostProblem[] {
    return this.drafts.newProblems().flatMap(({id}) => {
      const lostTry = this.additionsByPlace.get(id)?.readLostTry() ?? null
      return lostTry === null ? [] : [{id, lostTry}]
    })
  }

  /** Takes over the lost tries of a form that the end of the session closed. */
  resumeAfter(lostProblems: readonly LostProblem[]): void {
    for (const {id, lostTry} of lostProblems) {
      this.findAdding(id).resumeAfter(lostTry)
    }
  }

  private findAdding(placeId: string): ProblemAdding {
    const known = this.additionsByPlace.get(placeId)
    if (known !== undefined) return known
    const adding = this.additions.create({withIdea: true})
    this.additionsByPlace.set(placeId, adding)
    return adding
  }
}
