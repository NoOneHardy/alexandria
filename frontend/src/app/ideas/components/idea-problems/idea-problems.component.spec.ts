import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {buildIdeaProblem} from '../../../shared/testing/build-idea-problem'
import {IdeaProblemsComponent} from './idea-problems.component'

const LINKED_PROBLEM = buildIdeaProblem({id: 'cold-tea', title: 'Cold tea'})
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

interface IdeaProblems {
  matchingProblems: Signal<Idea['problems']>
  searchForm: FieldTree<{search: string}>
  link: (problemId: string) => Promise<void>
}

describe('IdeaProblemsComponent', () => {
  let fixture: ComponentFixture<IdeaProblemsComponent>
  let panel: IdeaProblems
  let forms: IdeaFormsService
  let linkedProblemIds: string[]
  let saveSucceeds: boolean

  beforeEach(() => {
    linkedProblemIds = []
    saveSucceeds = true
    TestBed.configureTestingModule({
      providers: [IdeaFormsService, provideRouter([])]
    })
    forms = TestBed.inject(IdeaFormsService)
    forms.startOverFor('kettle')
    fixture = TestBed.createComponent(IdeaProblemsComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('problems', [LINKED_PROBLEM])
    fixture.componentRef.setInput('allProblems', [
      LINKED_PROBLEM,
      LOUD_KETTLE,
      SLOW_KETTLE
    ])
    fixture.componentRef.setInput('linkProblem', (problemId: string) => {
      linkedProblemIds.push(problemId)
      return Promise.resolve(saveSucceeds)
    })
    panel = fixture.componentInstance as unknown as IdeaProblems
  })

  function isFormOpen(): boolean {
    return forms.isOpen(forms.buildRowKey('problems'))
  }

  it('offers no Problem to link until that is asked for', () => {
    expect(isFormOpen()).toBe(false)
  })

  it('offers only the Problems that are not linked yet', () => {
    fixture.componentInstance.openForm()

    expect(isFormOpen()).toBe(true)
    expect(panel.matchingProblems()).toEqual([LOUD_KETTLE, SLOW_KETTLE])
  })

  it('searches the Titles and statements of the Problems to link', () => {
    fixture.componentInstance.openForm()

    panel.searchForm.search().value.set('WHISTLE')

    expect(panel.matchingProblems()).toEqual([LOUD_KETTLE])
  })

  it('starts each time with an empty search', () => {
    fixture.componentInstance.openForm()
    panel.searchForm.search().value.set('whistle')

    fixture.componentInstance.openForm()

    expect(panel.searchForm.search().value()).toBe('')
  })

  it('links the chosen Problem and closes the form', async () => {
    fixture.componentInstance.openForm()

    await panel.link(SLOW_KETTLE.id)

    expect(linkedProblemIds).toEqual([SLOW_KETTLE.id])
    expect(isFormOpen()).toBe(false)
  })

  it('stays open when the Problem was not linked', async () => {
    saveSucceeds = false
    fixture.componentInstance.openForm()

    await panel.link(SLOW_KETTLE.id)

    expect(isFormOpen()).toBe(true)
  })
})
