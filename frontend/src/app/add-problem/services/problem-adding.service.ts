import {inject, Injectable} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {OnceOnlySaveService} from '../../shared/services/once-only-save.service'
import {ProblemsService} from '../../shared/services/problems.service'
import type {AddingOutcome} from '../models/adding-outcome'

/** Adds the Problem of one form, and never twice. Each form provides its own. */
@Injectable()
export class ProblemAddingService {
  private readonly problems = inject(ProblemsService)
  private readonly onceOnly = inject(OnceOnlySaveService).create<
    CreateProblem,
    Problem
  >({
    send: async (input) => {
      const outcome = await this.problems.create(input)
      return outcome.status === 'title-taken'
        ? outcome
        : {status: 'saved', saved: outcome.value}
    },
    findSaved: async (input) => {
      const problems = await this.problems.list()
      return problems.find((problem) => isProblemOf(input, problem)) ?? null
    },
    acknowledge: (problem) => {
      this.problems.acknowledgeAddition(problem)
    }
  })

  readonly readLostTry = this.onceOnly.readLostTry
  readonly resumeAfter = this.onceOnly.resumeAfter

  /** Whether a lost try of this form saved the Problem, so that no one else did. */
  isFromLostTry(problem: Problem): boolean {
    const lostTry = this.readLostTry()
    return lostTry !== null && isProblemOf(lostTry, problem)
  }

  /** Throws when the Problem wasn't added, or when that can't be found out. */
  async add(input: CreateProblem): Promise<AddingOutcome> {
    const outcome = await this.onceOnly.save(input)
    if (outcome.status === 'title-taken') return outcome
    return {
      status: outcome.status === 'saved' ? 'added' : 'added-before-change',
      problem: outcome.saved
    }
  }
}

// A Problem keeps no history, so its text alone tells whether it is the one.
function isProblemOf(
  {title, statement}: CreateProblem,
  problem: Problem
): boolean {
  return problem.title === title && problem.statement === statement
}
