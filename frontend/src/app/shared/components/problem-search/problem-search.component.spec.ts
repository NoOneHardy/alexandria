import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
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
  offersNew: Signal<boolean>
  choose: (problem: Idea['problems'][number]) => void
}

function openSearch(
  problems: Idea['problems'],
  anyLinked: boolean
): {fixture: ComponentFixture<ProblemSearchComponent>; search: ProblemSearch} {
  const fixture = TestBed.createComponent(ProblemSearchComponent)
  fixture.componentRef.setInput('problems', problems)
  fixture.componentRef.setInput('anyLinked', anyLinked)
  return {
    fixture,
    search: fixture.componentInstance as unknown as ProblemSearch
  }
}

it('searches the Titles and statements of the Problems to link', () => {
  const {search} = openSearch([LOUD_KETTLE, SLOW_KETTLE], false)
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE, SLOW_KETTLE])

  search.searchForm.search().value.set('WHISTLE')
  expect(search.matchingProblems()).toEqual([LOUD_KETTLE])

  search.searchForm.search().value.set('slow')
  expect(search.matchingProblems()).toEqual([SLOW_KETTLE])
})

it('finds a Problem by every word, in any order, with or without accents', () => {
  const cafeQueues = buildIdeaProblem({
    id: 'cafe-queues',
    title: 'Café queues are long',
    statement: 'The line reaches the street at noon'
  })
  const {search} = openSearch([LOUD_KETTLE, cafeQueues], false)

  for (const text of ['cafe', 'long queues', 'queues noon']) {
    search.searchForm.search().value.set(text)
    expect(search.matchingProblems(), text).toEqual([cafeQueues])
  }

  search.searchForm.search().value.set('queues whistle')
  expect(search.matchingProblems()).toEqual([])
})

it('hands out no other Problem while a choice is saved', () => {
  const {fixture, search} = openSearch([LOUD_KETTLE, SLOW_KETTLE], false)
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
  const problems = Array.from({length: 5}, (_, index) =>
    buildIdeaProblem({id: String(index), title: `Problem ${String(index)}`})
  )
  const {fixture, search} = openSearch(problems, false)
  expect(search.namedCount()).toBeNull()

  fixture.componentRef.setInput('onIdeaPage', true)
  expect(search.namedCount()).toBe(5)

  fixture.componentRef.setInput('problems', problems.slice(1))
  expect(search.namedCount()).toBeNull()
})

it('offers to add what was typed unless a Problem has that Title, and only where new ones can be added', () => {
  const {fixture, search} = openSearch([SLOW_KETTLE], true)
  search.searchForm.search().value.set('Kettle')
  expect(search.offersNew()).toBe(false)

  fixture.componentRef.setInput('takenTitles', ['Loud kettle', 'Slow kettle'])
  expect(search.offersNew()).toBe(true)

  search.searchForm.search().value.set(' loud KETTLE ')
  expect(search.offersNew()).toBe(false)

  search.searchForm.search().value.set('')
  expect(search.offersNew()).toBe(false)

  fixture.componentRef.setInput('problems', [])
  fixture.componentRef.setInput('anyLinked', false)
  expect(search.offersNew()).toBe(true)
})
