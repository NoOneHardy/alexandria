import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../../shared/services/draft.service'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {stubIntersectionObserver} from '../../../shared/testing/stub-intersection-observer'
import type {GraduationRequest} from '../../models/graduation-request'
import type {LooseEnd} from '../../models/loose-end'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {GraduationFormComponent} from './graduation-form.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Kettle', stage: 'ready'})
const REWRITE = buildProposal({id: 'rewrite', ideaId: 'kettle'})
const MERGE = buildMergeProposal({
  id: 'merge',
  originals: [
    {id: 'kettle', title: 'Kettle'},
    {id: 'teapot', title: 'Teapot'}
  ]
})

describe('GraduationFormComponent', () => {
  let fixture: ComponentFixture<GraduationFormComponent>
  let form: FieldTree<{link: string}>
  let http: HttpTestingController
  let drafts: GraduationLinkDraftsService
  let graduatedWith: string[]

  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    stubIntersectionObserver()
    graduatedWith = []
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ideaFormsProviders
      ]
    })
    http = TestBed.inject(HttpTestingController)
    drafts = TestBed.inject(GraduationLinkDraftsService)
  })

  function show(openProposals: Proposal[] = []): void {
    fixture = TestBed.createComponent(GraduationFormComponent)
    const inputs = {
      idea: KETTLE,
      openProposals,
      leads: true,
      graduate: (link: string) => {
        graduatedWith.push(link)
        return Promise.resolve(true)
      }
    }
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value)
    }
    form = (
      fixture.componentInstance as unknown as {graduationForm: typeof form}
    ).graduationForm
    TestBed.tick()
  }

  async function press(
    proposals: Proposal[] | null
  ): Promise<{request: GraduationRequest; submitting: Promise<unknown>}> {
    const submitting = submit(form)
    await settle()
    flushResponse(
      http.expectOne('/api/ideas/kettle/proposals'),
      proposals,
      proposals === null ? 500 : 200
    )
    await settle()
    const opened = TestBed.inject(Dialog).openDialogs[0]
    const {request} = opened?.componentInstance as unknown as {
      request: GraduationRequest
    }
    return {request, submitting}
  }

  it('starts with the link typed for the Idea elsewhere and keeps what is typed here', () => {
    drafts.keep('kettle', 'github.com/exa')
    show()
    expect(form.link().value()).toBe('github.com/exa')

    form.link().value.set('github.com/example')
    TestBed.tick()

    expect(drafts.read('kettle')).toBe('github.com/example')
  })

  it('keeps what was typed when the Idea changes meanwhile', () => {
    show()
    form.link().value.set('github.com/example')
    TestBed.tick()

    fixture.componentRef.setInput('idea', {...KETTLE, version: 2})
    TestBed.tick()

    expect(form.link().value()).toBe('github.com/example')
  })

  it('lists a Question first that was asked while the form was shown', () => {
    const ask = (text: string) => ({
      id: text,
      text,
      blocking: false,
      answer: null
    })
    show()
    fixture.componentRef.setInput('idea', {
      ...KETTLE,
      id: 'teapot',
      questions: [ask('Before?')]
    })
    TestBed.tick()
    fixture.componentRef.setInput('idea', {
      ...KETTLE,
      id: 'teapot',
      questions: [ask('Before?'), ask('Meanwhile?')]
    })
    const {looseEnds} = fixture.componentInstance as unknown as {
      looseEnds: Signal<LooseEnd[]>
    }

    expect(looseEnds()[0]?.texts).toEqual(['Meanwhile?', 'Before?'])
  })

  it('asks nothing while the link is missing or wrong', async () => {
    show()

    await submit(form)

    http.expectNone('/api/ideas/kettle/proposals')
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
  })

  it('confirms the completed link with the Proposals as they are now, and Graduates with it', async () => {
    show()
    form.link().value.set(' github.com/example ')
    const {request, submitting} = await press([REWRITE, MERGE])

    expect(form.link().value()).toBe('https://github.com/example')
    expect(request).toMatchObject({
      title: 'Kettle',
      link: 'https://github.com/example',
      looseEnds: [{place: 'proposal'}],
      staleMerges: [{id: 'merge'}]
    })
    expect(graduatedWith).toEqual([])
    await request.graduate()
    expect(graduatedWith).toEqual(['https://github.com/example'])

    TestBed.inject(Dialog).closeAll()
    await submitting
  })

  it('confirms with the Proposals it knows when they can not be read again', async () => {
    show([MERGE])
    form.link().value.set('https://github.com/example')
    const {request, submitting} = await press(null)

    expect(request.staleMerges).toEqual([MERGE])

    TestBed.inject(Dialog).closeAll()
    await submitting
  })

  it('asks nothing once the session has ended', async () => {
    localStorage.setItem('alexandria-logged-in', 'true')
    show()
    form.link().value.set('https://github.com/example')
    const submitting = submit(form)
    await settle()
    flushResponse(http.expectOne('/api/ideas/kettle/proposals'), null, 401)
    await submitting

    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
    expect(TestBed.inject(DraftService).readInterruptedForm()).toBe(
      TestBed.inject(IdeaFormsService).buildGraduationKey()
    )
  })

  it('says that it is checking until the confirmation opens', async () => {
    show()
    const {checking} = fixture.componentInstance as unknown as {
      checking: Signal<boolean>
    }
    form.link().value.set('https://github.com/example')
    const submitting = submit(form)
    await settle()
    expect(checking()).toBe(true)

    flushResponse(http.expectOne('/api/ideas/kettle/proposals'), [])
    await settle()
    expect(checking()).toBe(false)

    TestBed.inject(Dialog).closeAll()
    await submitting
  })

  it('asks nothing of a person who left meanwhile', async () => {
    show()
    form.link().value.set('https://github.com/example')
    const submitting = submit(form)
    await settle()
    fixture.destroy()
    flushResponse(http.expectOne('/api/ideas/kettle/proposals'), [])
    await submitting

    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
  })
})
