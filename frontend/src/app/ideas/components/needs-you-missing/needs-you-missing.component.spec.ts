import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {ProblemsService} from '../../../shared/services/problems.service'
import {buildIdea} from '../../../shared/testing/build-idea'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {IdeaActionsService} from '../../services/idea-actions.service'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {IdeaWritesService} from '../../services/idea-writes.service'
import {NeedsYouMissingComponent} from './needs-you-missing.component'

const COLD_TEA: Problem = {
  id: 'cold-tea',
  title: 'Cold tea',
  statement: 'Tea gets cold',
  version: 1
}
const LONELY_TEA: Problem = {...COLD_TEA, id: 'lonely', title: 'Lonely tea'}

interface NeedsYouMissing {
  missing: Signal<{requirement: string; label: string; formKey: string}[]>
  linkableProblems: Signal<Problem[] | null>
  problemsLoadFailed: Signal<boolean>
  loadProblems: () => Promise<void>
}

describe('NeedsYouMissingComponent', () => {
  let fixture: ComponentFixture<NeedsYouMissingComponent>
  let panel: NeedsYouMissing
  let forms: IdeaFormsService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ideaFormsProviders,
        IdeaWritesService,
        IdeaActionsService
      ]
    })
    http = TestBed.inject(HttpTestingController)
    forms = TestBed.inject(IdeaFormsService)
    forms.startOverFor('kettle')
    fixture = TestBed.createComponent(NeedsYouMissingComponent)
    panel = fixture.componentInstance as unknown as NeedsYouMissing
    fixture.componentRef.setInput(
      'idea',
      buildIdea({
        id: 'kettle',
        stage: 'explored',
        missingRequirements: ['problem', 'scale', 'first-step']
      })
    )
    fixture.componentRef.setInput('nextStage', 'shaped')
    TestBed.tick()
  })

  it('names each missing requirement with the form that its row on the page of the Idea has', () => {
    expect(panel.missing()).toEqual([
      {
        requirement: 'problem',
        label: 'Link a Problem',
        formKey: 'kettle:problems'
      },
      {
        requirement: 'scale',
        label: 'Choose the Scale',
        formKey: 'kettle:scale'
      },
      {
        requirement: 'first-step',
        label: 'Write the First Step',
        formKey: 'kettle:first-step'
      }
    ])
  })

  it('loads the Problems to link once their form opens, until another try works', async () => {
    http.expectNone('/api/problems')

    forms.open('kettle:problems')
    TestBed.tick()
    flushResponse(http.expectOne('/api/problems'), null, 500)
    await settle()
    expect(panel.problemsLoadFailed()).toBe(true)
    expect(panel.linkableProblems()).toBeNull()

    const retrying = panel.loadProblems()
    expect(panel.problemsLoadFailed()).toBe(false)
    flushResponse(http.expectOne('/api/problems'), [COLD_TEA])
    await retrying
    expect(panel.linkableProblems()).toEqual([COLD_TEA])
  })

  it('offers a Problem that is added over the page while the form is open', async () => {
    forms.open('kettle:problems')
    TestBed.tick()
    flushResponse(http.expectOne('/api/problems'), [COLD_TEA])
    await settle()

    TestBed.inject(ProblemsService).acknowledgeAddition({
      problem: LONELY_TEA,
      withIdea: false
    })
    TestBed.tick()
    flushResponse(http.expectOne('/api/problems'), [COLD_TEA, LONELY_TEA])
    await settle()

    expect(panel.linkableProblems()).toEqual([COLD_TEA, LONELY_TEA])
  })

  it('keeps the newest Problems when an older load answers last', async () => {
    const older = panel.loadProblems()
    const olderRequest = http.expectOne('/api/problems')
    const newer = panel.loadProblems()
    flushResponse(http.expectOne('/api/problems'), [COLD_TEA, LONELY_TEA])
    await newer
    flushResponse(olderRequest, [COLD_TEA])
    await older

    expect(panel.linkableProblems()).toEqual([COLD_TEA, LONELY_TEA])
  })
})
