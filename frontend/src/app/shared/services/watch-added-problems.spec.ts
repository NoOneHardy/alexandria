import {provideHttpClient} from '@angular/common/http'
import {TestBed} from '@angular/core/testing'
import {expect, it, vi} from 'vitest'
import {buildProblem} from '../testing/build-problem'
import {ProblemsService} from './problems.service'
import {watchAddedProblems} from './watch-added-problems'

it('tells of each Problem that is added from now on, not of one from before', () => {
  TestBed.configureTestingModule({providers: [provideHttpClient()]})
  const problems = TestBed.inject(ProblemsService)
  const show = vi.fn()
  problems.acknowledgeAddition({
    problem: buildProblem({id: 'before'}),
    withIdea: false
  })
  TestBed.runInInjectionContext(() => {
    watchAddedProblems(show)
  })
  TestBed.tick()
  expect(show).not.toHaveBeenCalled()

  const tea = {problem: buildProblem({id: 'tea'}), withIdea: true}
  problems.acknowledgeAddition(tea)
  TestBed.tick()

  expect(show).toHaveBeenCalledExactlyOnceWith(tea)
})
