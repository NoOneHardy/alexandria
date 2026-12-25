import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {buildIdea} from '../../testing/build-idea'
import {IdeaSearchComponent} from './idea-search.component'

const TEAPOT = buildIdea({
  id: 'teapot',
  title: 'Self-warming teapot',
  coreStatement: 'Tea stays warm'
})
const KETTLE = buildIdea({
  id: 'kettle',
  title: 'Kettle that waits',
  coreStatement: 'It boils when the teapot is empty'
})
const CLOCK = buildIdea({
  id: 'clock',
  title: 'Pantry clock',
  coreStatement: 'Shows what to eat next'
})
const TEA_SET = buildIdea({id: 'set', title: 'A teapot with cups'})

interface IdeaSearch {
  rows: Signal<{idea: Idea; note: string; refused: boolean}[]>
  searchForm: FieldTree<{search: string}>
  choose: (row: {idea: Idea; note: string; refused: boolean}) => void
}

describe('IdeaSearchComponent', () => {
  let fixture: ComponentFixture<IdeaSearchComponent>
  let search: IdeaSearch

  beforeEach(() => {
    fixture = TestBed.createComponent(IdeaSearchComponent)
    fixture.componentRef.setInput('label', 'Which Idea is it linked to?')
    fixture.componentRef.setInput('ideas', [TEAPOT, KETTLE, CLOCK, TEA_SET])
    fixture.componentRef.setInput('likely', [
      {ideaId: TEAPOT.id, reason: 'Related'}
    ])
    fixture.componentRef.setInput(
      'refusals',
      new Map([[TEA_SET.id, 'Already linked']])
    )
    search = fixture.componentInstance as unknown as IdeaSearch
  })

  function listRows(): [string, string, boolean][] {
    return search
      .rows()
      .map(({idea, note, refused}) => [idea.id, note, refused])
  }

  it('starts with the likely Ideas and their reason, then the others by Title', () => {
    expect(listRows()).toEqual([
      ['teapot', 'Related', false],
      ['kettle', KETTLE.coreStatement, false],
      ['clock', CLOCK.coreStatement, false]
    ])
  })

  it('finds matches in the Title first, and last those that can’t be chosen, with the reason', () => {
    search.searchForm.search().value.set(' TEAPOT')

    expect(listRows()).toEqual([
      ['teapot', 'Related', false],
      ['kettle', KETTLE.coreStatement, false],
      ['set', 'Already linked', true]
    ])
  })

  it('shows the reasons when no Idea can be chosen', () => {
    fixture.componentRef.setInput('ideas', [TEA_SET])

    expect(listRows()).toEqual([['set', 'Already linked', true]])
  })

  it('refuses an Idea also when it is likely', () => {
    fixture.componentRef.setInput(
      'refusals',
      new Map([[TEAPOT.id, 'Already linked']])
    )
    search.searchForm.search().value.set('self-warming')

    expect(listRows()).toEqual([['teapot', 'Already linked', true]])
  })

  it('hands out only an Idea that can be chosen', () => {
    const chosen = vi.fn()
    fixture.componentInstance.chosen.subscribe(chosen)

    search.choose({idea: TEA_SET, note: 'Already linked', refused: true})
    expect(chosen).not.toHaveBeenCalled()

    search.choose({idea: CLOCK, note: '', refused: false})
    expect(chosen).toHaveBeenCalledExactlyOnceWith(CLOCK)
  })
})
