import {inject, Injectable} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {AddedProblem} from '../models/added-problem'
import type {AddingOutcome} from '../models/adding-outcome'
import type {ProblemAdding} from '../models/problem-adding'
import {OnceOnlySaveService} from './once-only-save.service'
import {ProblemsService} from './problems.service'

/** Adds what a form writes as a new Problem, and never twice. */
@Injectable({providedIn: 'root'})
export class ProblemAddingService {
  private readonly problems = inject(ProblemsService)
  private readonly onceOnly = inject(OnceOnlySaveService)

  /** For one new Problem, which it remembers the lost try of. */
  create({withIdea}: Pick<AddedProblem, 'withIdea'>): ProblemAdding {
    const {save, readLostTry, resumeAfter} = this.onceOnly.create<
      CreateProblem,
      Problem
    >({
      send: async (input) => {
        const outcome = await this.problems.create(input, {withIdea})
        return outcome.status === 'title-taken'
          ? outcome
          : {status: 'saved', saved: outcome.value}
      },
      findSaved: async (input) => {
        const problems = await this.problems.list()
        return problems.find((problem) => isProblemOf(input, problem)) ?? null
      },
      acknowledge: (problem) => {
        this.problems.acknowledgeAddition({problem, withIdea})
      }
    })
    return {
      readLostTry,
      resumeAfter,
      isFromLostTry: (problem) => {
        const lostTry = readLostTry()
        return lostTry !== null && isProblemOf(lostTry, problem)
      },
      add: async (input): Promise<AddingOutcome> => {
        const outcome = await save(input)
        if (outcome.status === 'title-taken') return outcome
        return {
          status: outcome.status === 'saved' ? 'added' : 'added-before-change',
          problem: outcome.saved
        }
      }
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
