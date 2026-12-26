import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {expect, it, vi} from 'vitest'
import {buildIdeaProblem} from '../../testing/build-idea-problem'
import {ProblemSearchComponent} from './problem-search.component'

const LOUD_KETTLE = buildIdeaProblem({
  id: 'loud-kettle',
  title: 'Loud kettle',
  statement: 'The whistle wakes the flat.'
})
const SLOW_KETTLE = buildIdeaProblem({
  id: 'slow-kettle',
  title: 'Slow kettle',
  statement: 'Waiting for water is dull.'
})

interface ProblemSearch {
  matchingProblems: Signal<Idea['problems']>
  searchForm: FieldTree<{search: string}>
  namedCount: Signal<number | null>
  choose: (problem: Idea['problems'][number]) => void
}

it('searches the Titles and statements of the Problems to link', () => {
  const fixture = TestBed.createComponent(ProblemSearchComponent)
  fixture.componentRef.setInput('problems', [LOUD_KETTLE, SLOW_KETTLE])
  fixture.componentRef.setInput('anyLinked', false)
  const search = fixture.componentInstance as unknown as ProblemSearch
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE, SLOW_KETTLE])

  search.searchForm.search().value.set('WHISTLE')
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE])

  search.searchForm.search().value.set('slow')
  expect(search.matchingProblems()).toEqual([SLOW_KETTLE])
})

it('hands out no other Problem while a choice is saved', () => {
  const fixture = TestBed.createComponent(ProblemSearchComponent)
  fixture.componentRef.setInput('problems', [LOUD_KETTLE, SLOW_KETTLE])
  fixture.componentRef.setInput('anyLinked', false)
  const search = fixture.componentInstance as unknown as ProblemSearch
  const chosen = vi.fn()
  fixture.componentInstance.chosen.subscribe(chosen)

  fixture.componentRef.setInput('disabled', true)
  search.choose(LOUD_KETTLE)
  expect(chosen).not.toHaveBeenCalled()

  fixture.componentRef.setInput('disabled', false)
  search.choose(SLOW_KETTLE)
  expect(chosen).toHaveBeenCalledExactlyOnceWith(SLOW_KETTLE)
})

it('says on an Idea’s page how many Problems a list of more than four holds', () => {
  const fixture = TestBed.createComponent(ProblemSearchComponent)
  const problems = Array.from({length: 5}, (_, index) =>
    buildIdeaProblem({id: String(index), title: `Problem ${String(index)}`})
  )
  fixture.componentRef.setInput('problems', problems)
  fixture.componentRef.setInput('anyLinked', false)
  const search = fixture.componentInstance as unknown as ProblemSearch
  expect(search.namedCount()).toBeNull()

  fixture.componentRef.setInput('onIdeaPage', true)
  expect(search.namedCount()).toBe(5)

  fixture.componentRef.setInput('problems', problems.slice(1))
  expect(search.namedCount()).toBeNull()
})
