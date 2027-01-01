import {computed, linkedSignal, type Signal} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {CloseMatch} from '../models/close-match'
import {createSimilarProblemsFinder} from './create-similar-problems-finder'
import {holdWhilePressed} from './hold-while-pressed'
import {keepOrderOfCloseCalls} from './keep-order-of-close-calls'

/**
 * The Problems that resemble the one being written, the closest first. Called in an
 * injection context.
 */
export function followSimilarProblems(
  written: Signal<CreateProblem>,
  problems: Signal<readonly Problem[]>
): Signal<Problem[]> {
  const findSimilar = computed(() => createSimilarProblemsFinder(problems()))
  const matches = linkedSignal<CloseMatch<Problem>[], CloseMatch<Problem>[]>({
    source: () => findSimilar()(written()),
    computation: (found, previous) =>
      keepOrderOfCloseCalls(found, previous?.value)
  })
  return holdWhilePressed(() => matches().map(({entry}) => entry))
}
