import {effect, inject, untracked} from '@angular/core'
import type {AddedProblem} from '../models/added-problem'
import {ProblemsService} from './problems.service'

/**
 * Tells a page of each Problem that is added over it from now on. Called in an
 * injection context.
 */
export function watchAddedProblems(show: (added: AddedProblem) => void): void {
  const {lastAdded} = inject(ProblemsService)
  const addedBefore = lastAdded()
  effect(() => {
    const added = lastAdded()
    if (added === null || added === addedBefore) return
    untracked(() => {
      show(added)
    })
  })
}
