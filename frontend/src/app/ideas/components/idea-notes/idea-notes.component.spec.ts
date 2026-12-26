import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {IdeaNotesComponent} from './idea-notes.component'

interface IdeaNotes {
  shownNotes: Signal<{note: Contribution}[]>
  nextCount: Signal<number>
  showOlder: () => void
}

function buildNotes(count: number): Contribution[] {
  return Array.from({length: count}, (_, index) =>
    buildContribution({kind: 'note', body: `Note ${String(index + 1)}`})
  )
}

describe('IdeaNotesComponent', () => {
  let fixture: ComponentFixture<IdeaNotesComponent>
  let notes: IdeaNotes

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ideaFormsProviders, provideRouter([])]
    })
    fixture = TestBed.createComponent(IdeaNotesComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('addNote', () => Promise.resolve(true))
    notes = fixture.componentInstance as unknown as IdeaNotes
  })

  function show(contributions: Contribution[]): void {
    fixture.componentRef.setInput('contributions', contributions)
  }

  function listShown(): string[] {
    return notes.shownNotes().map(({note}) => note.body)
  }

  it('lists the Notes newest first and no other change', () => {
    show([
      buildContribution({kind: 'captured', body: 'A kettle'}),
      ...buildNotes(2),
      buildContribution({kind: 'question-added', body: 'Who shares it?'})
    ])

    expect(listShown()).toEqual(['Note 2', 'Note 1'])
    expect(notes.nextCount()).toBe(0)
  })

  it('shows the three newest Notes, then ten more at a time', () => {
    show(buildNotes(15))

    expect(listShown()).toEqual(['Note 15', 'Note 14', 'Note 13'])
    expect(notes.nextCount()).toBe(10)

    notes.showOlder()
    expect(listShown()).toHaveLength(13)
    expect(notes.nextCount()).toBe(2)

    notes.showOlder()
    expect(listShown()).toHaveLength(15)
    expect(listShown().at(-1)).toBe('Note 1')
    expect(notes.nextCount()).toBe(0)
  })
})
