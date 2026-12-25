import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {expect, it} from 'vitest'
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
}

it('searches the Titles and statements of the Problems to link', () => {
  const fixture = TestBed.createComponent(ProblemSearchComponent)
  fixture.componentRef.setInput('problems', [LOUD_KETTLE, SLOW_KETTLE])
  const search = fixture.componentInstance as unknown as ProblemSearch
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE, SLOW_KETTLE])

  search.searchForm.search().value.set('WHISTLE')
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE])

  search.searchForm.search().value.set('slow')
  expect(search.matchingProblems()).toEqual([SLOW_KETTLE])
})
