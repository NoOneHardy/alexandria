import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {flushResponse} from '../../../shared/testing/flush-response'
import type {CaptureRefusal} from '../../models/capture-refusal'
import type {TitleHolder} from '../../models/title-holder'
import {CaptureIdeaComponent} from './capture-idea.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Tea-minded kettle'})
const READY_DRAFT: CaptureIdeaDraft = {
  title: 'Self-warming teapot',
  coreStatement: 'A teapot that stays warm',
  ideaType: 'software',
  scale: null,
  problems: [],
  questions: [],
  assumptions: []
}

interface CaptureForm {
  form: FieldTree<CaptureIdeaDraft>
  draft: WritableSignal<CaptureIdeaDraft>
  titleHolder: Signal<TitleHolder | null>
  missingParts: Signal<string>
  laidParts: Signal<boolean[]>
  moreSummary: Signal<string>
  refusal: Signal<CaptureRefusal | null>
  settleTitle: () => void
}

describe('CaptureIdeaComponent', () => {
  let fixture: ComponentFixture<CaptureIdeaComponent>
  let capture: CaptureForm
  let http: HttpTestingController

  beforeEach(async () => {
    sessionStorage.clear()
    vi.useFakeTimers()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    await openForm([KETTLE])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function openForm(otherIdeas: Idea[]): Promise<void> {
    fixture = TestBed.createComponent(CaptureIdeaComponent)
    capture = fixture.componentInstance as unknown as CaptureForm
    flushResponse(http.expectOne('/api/ideas'), otherIdeas)
    await vi.advanceTimersByTimeAsync(0)
  }

  function type(change: Partial<CaptureIdeaDraft>): void {
    capture.draft.update((draft) => ({...draft, ...change}))
    TestBed.tick()
  }

  it('lays one part for each required part that is valid', () => {
    expect(capture.missingParts()).toBe('Title, Core Statement, Idea Type')
    expect(capture.laidParts()).toEqual([false, false, false])

    type({coreStatement: READY_DRAFT.coreStatement})
    expect(capture.missingParts()).toBe('Title, Idea Type')
    expect(capture.laidParts()).toEqual([false, true, false])

    type(READY_DRAFT)
    expect(capture.missingParts()).toBe('')
    expect(capture.laidParts()).toEqual([true, true, true])
  })

  it('says which text is too long', () => {
    type({
      ...READY_DRAFT,
      title: 'x'.repeat(61),
      coreStatement: 'x'.repeat(5000)
    })

    expect(capture.missingParts()).toBe(
      'a shorter Title, a shorter Core Statement'
    )
  })

  it('tells of a taken Title after a pause in typing, whatever its case', () => {
    type({...READY_DRAFT, title: ' tea-minded KETTLE '})
    vi.advanceTimersByTime(699)
    expect(capture.titleHolder()).toBeNull()

    vi.advanceTimersByTime(1)
    expect(capture.titleHolder()).toEqual({
      ideaId: KETTLE.id,
      mergedIntoTitle: null
    })
    expect(capture.missingParts()).toBe('another Title')

    type({title: 'Tea-minded kettles'})
    expect(capture.titleHolder()).toBeNull()
    expect(capture.missingParts()).toBe('')
  })

  it('tells of a taken Title at once when the field is left', () => {
    type({title: KETTLE.title})

    capture.settleTitle()

    expect(capture.titleHolder()?.ideaId).toBe(KETTLE.id)
  })

  it('leads from a merged original to the Idea at the end of its Merges', async () => {
    await openForm([
      {...KETTLE, mergedIntoTitle: 'Tea set'},
      buildIdea({
        id: 'set',
        title: 'Tea set',
        mergedIntoTitle: 'Tea house'
      }),
      buildIdea({id: 'house', title: 'Tea house'})
    ])
    type({title: KETTLE.title})
    capture.settleTitle()

    expect(capture.titleHolder()).toEqual({
      ideaId: 'house',
      mergedIntoTitle: 'Tea house'
    })
  })

  it('sums up what "Add more" holds, without blank entries', () => {
    expect(capture.moreSummary()).toBe('')

    type({
      questions: [{text: 'Who shares it?'}, {text: ' '}],
      assumptions: [{text: 'People drink tea'}, {text: 'Every day'}],
      scale: 'large',
      problems: [{id: 'cold-tea', title: 'Tea gets cold'}]
    })

    expect(capture.moreSummary()).toBe(
      '1 Question, 2 Assumptions, Scale Large, 1 Problem'
    )
  })

  it('has its text again after the session ended, once', async () => {
    type(READY_DRAFT)
    fixture.destroy()

    await openForm([])
    expect(capture.form().value()).toEqual(READY_DRAFT)
    expect(capture.refusal()).toBeNull()

    await logIn()
    fixture.destroy()
    await openForm([])
    expect(capture.form().value().title).toBe('')
  })

  it('opens empty when "Capture" is pressed, also after the session ended', async () => {
    type(READY_DRAFT)
    fixture.destroy()
    const router = TestBed.inject(Router)
    vi.spyOn(router, 'currentNavigation').mockReturnValue({
      trigger: 'imperative',
      previousNavigation: {}
    } as ReturnType<Router['currentNavigation']>)

    await openForm([])

    expect(capture.form().value().title).toBe('')
  })

  it('discards its text when it is closed', async () => {
    await logIn()
    type(READY_DRAFT)
    fixture.destroy()

    await openForm([])

    expect(capture.form().value().title).toBe('')
  })

  describe('while an Idea is captured', () => {
    const TEAPOT = buildIdea({
      id: 'teapot',
      title: READY_DRAFT.title,
      coreStatement: READY_DRAFT.coreStatement,
      ideaType: 'software',
      contributions: [
        buildContribution({kind: 'captured', body: READY_DRAFT.coreStatement})
      ]
    })
    let submitted: Promise<boolean>

    beforeEach(async () => {
      await logIn()
      type(READY_DRAFT)
      submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
    })

    function answer(body: object, status: number): void {
      flushResponse(
        http.expectOne({method: 'POST', url: '/api/ideas'}),
        body,
        status
      )
    }

    function loseAnswer(method: 'GET' | 'POST'): void {
      http
        .expectOne({method, url: '/api/ideas'})
        .error(new ProgressEvent('error'))
    }

    async function readMessage(): Promise<string | undefined> {
      await submitted
      await vi.advanceTimersByTimeAsync(0)
      return TestBed.inject(MessageService).message()?.text
    }

    const TITLE_TAKEN = {
      type: IDEA_TITLE_TAKEN_TYPE,
      title: 'Title taken',
      status: 409,
      detail: 'Choose another Title',
      ideaId: 'other-teapot'
    }

    it('says so when the form is closed, and then that it worked', async () => {
      fixture.destroy()
      await vi.advanceTimersByTimeAsync(0)
      expect(TestBed.inject(MessageService).message()?.text).toBe(
        'Still capturing “Self-warming teapot” …'
      )

      answer(TEAPOT, 201)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark'
      )
    })

    it('says after the form is closed that the Title is taken', async () => {
      fixture.destroy()
      answer(TITLE_TAKEN, 409)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” was not captured, because another Idea has this Title'
      )
    })

    it('says after the form is closed that the Idea was refused', async () => {
      fixture.destroy()
      answer({}, 400)

      expect(await readMessage()).toBe('“Self-warming teapot” was not captured')
    })

    it('says after the form is closed that nobody knows whether it worked', async () => {
      fixture.destroy()
      loseAnswer('POST')
      await vi.advanceTimersByTimeAsync(0)
      loseAnswer('GET')

      expect(await readMessage()).toBe(
        'Alexandria didn’t answer, so “Self-warming teapot” may not be captured. Look for it in your Ideas before you capture it again.'
      )
    })

    it('says after the next login that the end of the session kept a closed form’s Idea out', async () => {
      const keep = vi.spyOn(TestBed.inject(MessageService), 'keepForAfterLogin')
      fixture.destroy()
      TestBed.inject(SessionService).end()
      answer({}, 401)
      await submitted

      expect(keep).toHaveBeenCalledWith(
        '“Self-warming teapot” was not captured, because you were logged out'
      )
    })

    it('takes no changes until the answer is in', async () => {
      expect(capture.form.title().readonly()).toBe(true)

      answer({}, 400)
      await submitted

      expect(capture.form.title().readonly()).toBe(false)
      expect(capture.refusal()).toEqual({kind: 'failed'})
    })

    it('carries a lost try over the login, so that it isn’t captured twice', async () => {
      loseAnswer('POST')
      await vi.advanceTimersByTimeAsync(0)
      loseAnswer('GET')
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([])

      const retried = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
      await retried
      await vi.advanceTimersByTimeAsync(0)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark'
      )
    })

    it('names the Idea that the server says holds the Title', async () => {
      answer(TITLE_TAKEN, 409)
      await submitted

      expect(capture.missingParts()).toBe('another Title')
      expect(capture.titleHolder()).toEqual({
        ideaId: 'other-teapot',
        mergedIntoTitle: null
      })
    })

    it('says that a lost try was saved without what changed since', async () => {
      loseAnswer('POST')
      await vi.advanceTimersByTimeAsync(0)
      loseAnswer('GET')
      await submitted
      expect(capture.refusal()).toEqual({kind: 'unanswered'})

      type({title: 'Teapot that stays warm'})
      const retried = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
      await retried

      expect(capture.refusal()).toEqual({
        kind: 'captured-before-change',
        ideaId: TEAPOT.id,
        title: TEAPOT.title
      })
      expect(capture.form().value().title).toBe('Teapot that stays warm')
    })
  })

  async function logIn(): Promise<void> {
    const loaded = TestBed.inject(SessionService).load()
    flushResponse(http.expectOne('/api/me'), {
      id: 'account-1',
      displayName: 'Ada Lovelace',
      avatarUrl: null
    })
    await loaded
  }
})
