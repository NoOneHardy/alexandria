import {LiveAnnouncer} from '@angular/cdk/a11y'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {SuggestedProblemTitleService} from '../../../shared/services/suggested-problem-title.service'
import {buildProblem} from '../../../shared/testing/build-problem'
import {flushResponse} from '../../../shared/testing/flush-response'
import {stubIntersectionObserver} from '../../../shared/testing/stub-intersection-observer'
import {logIn} from '../../../shared/testing/log-in'
import {buildProblemTitleTaken} from '../../../shared/testing/build-problem-title-taken'
import type {AddingRefusal} from '../../models/adding-refusal'
import {AddProblemComponent} from './add-problem.component'

const TEA = buildProblem({id: 'tea', title: 'Cold tea'})
const READY_DRAFT: CreateProblem = {
  title: 'Loud kitchen',
  statement: 'The kettle wakes the flat'
}
const KITCHEN = buildProblem({id: 'kitchen', ...READY_DRAFT})

interface AddForm {
  form: FieldTree<CreateProblem>
  draft: WritableSignal<CreateProblem>
  otherProblems: Signal<Problem[]>
  titleHolderId: Signal<string | null>
  missingParts: Signal<string>
  titleValid: Signal<boolean>
  statementValid: Signal<boolean>
  refusal: Signal<AddingRefusal | null>
  settleTitle: () => void
}

describe('AddProblemComponent', () => {
  let fixture: ComponentFixture<AddProblemComponent>
  let add: AddForm
  let http: HttpTestingController

  beforeEach(async () => {
    sessionStorage.clear()
    vi.useFakeTimers()
    stubIntersectionObserver()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{path: 'add-problem', outlet: 'sheet', children: []}])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    await openForm([TEA])
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function openForm(others: Problem[]): Promise<void> {
    fixture = TestBed.createComponent(AddProblemComponent)
    add = fixture.componentInstance as unknown as AddForm
    flushResponse(http.expectOne('/api/problems'), others)
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await vi.advanceTimersByTimeAsync(0)
  }

  function type(change: Partial<CreateProblem>): void {
    add.draft.update((draft) => ({...draft, ...change}))
    TestBed.tick()
  }

  it('makes the sign from the Title and lays the ground with the statement', () => {
    expect(add.missingParts()).toBe('Title, statement')
    expect([add.titleValid(), add.statementValid()]).toEqual([false, false])

    type({title: READY_DRAFT.title})
    expect(add.missingParts()).toBe('statement')
    expect([add.titleValid(), add.statementValid()]).toEqual([true, false])

    type(READY_DRAFT)
    expect(add.missingParts()).toBe('')
    expect([add.titleValid(), add.statementValid()]).toEqual([true, true])
  })

  it('says which text is too long', () => {
    type({title: 'x'.repeat(61), statement: 'x'.repeat(301)})

    expect(add.missingParts()).toBe('a shorter Title, a shorter statement')
  })

  it('tells of a taken Title after a pause in typing, whatever its case', () => {
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce')
    type({...READY_DRAFT, title: ' cold TEA '})
    vi.advanceTimersByTime(699)
    expect(add.titleHolderId()).toBeNull()

    vi.advanceTimersByTime(1)
    TestBed.tick()
    expect(add.titleHolderId()).toBe(TEA.id)
    expect(add.missingParts()).toBe('another Title')
    expect(announce).toHaveBeenCalledExactlyOnceWith(
      'Another Problem already has this Title.'
    )

    type({title: 'Cold teas'})
    expect(add.titleHolderId()).toBeNull()
  })

  it('tells of a taken Title at once when the field is left', () => {
    type({title: TEA.title})

    add.settleTitle()

    expect(add.titleHolderId()).toBe(TEA.id)
  })

  it('sends nothing for a Title that is taken, also without a pause in typing', async () => {
    type({...READY_DRAFT, title: TEA.title})

    await submit(add.form)

    http.expectNone({method: 'POST', url: '/api/problems'})
    expect(add.titleHolderId()).toBe(TEA.id)
  })

  it('starts with the Title that was searched for, once', async () => {
    TestBed.inject(SuggestedProblemTitleService).suggest('Squeaky door')
    await openForm([])
    expect(add.form().value()).toEqual({title: 'Squeaky door', statement: ''})

    await openForm([])
    expect(add.form().value().title).toBe('')
  })

  it('has its text again after the session ended, once', async () => {
    type(READY_DRAFT)
    fixture.destroy()

    await openForm([])
    expect(add.form().value()).toEqual(READY_DRAFT)
    expect(add.refusal()).toBeNull()

    await logIn()
    fixture.destroy()
    await openForm([])
    expect(add.form().value().title).toBe('')
  })

  it('opens empty when "Add a Problem" is pressed, also after the session ended', async () => {
    type(READY_DRAFT)
    fixture.destroy()
    vi.spyOn(TestBed.inject(Router), 'currentNavigation').mockReturnValue({
      trigger: 'imperative',
      previousNavigation: {}
    } as ReturnType<Router['currentNavigation']>)

    await openForm([])

    expect(add.form().value().title).toBe('')
  })

  describe('while a Problem is added', () => {
    let submitted: Promise<boolean>

    beforeEach(async () => {
      await logIn()
      type({...READY_DRAFT, title: ` ${READY_DRAFT.title} `})
      submitted = submit(add.form)
      await vi.advanceTimersByTimeAsync(0)
    })

    function answer(body: object, status: number): void {
      const request = http.expectOne({method: 'POST', url: '/api/problems'})
      expect(request.request.body).toEqual(READY_DRAFT)
      flushResponse(request, body, status)
    }

    function loseAnswer(method: 'GET' | 'POST'): void {
      http
        .expectOne({method, url: '/api/problems'})
        .error(new ProgressEvent('error'))
    }

    async function loseTry(): Promise<void> {
      loseAnswer('POST')
      await vi.advanceTimersByTimeAsync(0)
      loseAnswer('GET')
    }

    async function readMessage(): Promise<string | undefined> {
      await submitted
      await vi.advanceTimersByTimeAsync(0)
      return TestBed.inject(MessageService).message()?.text
    }

    it('takes no changes until the answer is in', async () => {
      expect(add.form.title().readonly()).toBe(true)

      answer({}, 400)
      await submitted

      expect(add.form.title().readonly()).toBe(false)
      expect(add.refusal()).toEqual({kind: 'failed'})
    })

    it('says that it is added, and offers to open it or to add another', async () => {
      answer(KITCHEN, 201)

      expect(await readMessage()).toBe('“Loud kitchen” is added')
      expect(
        TestBed.inject(MessageService)
          .message()
          ?.actions?.map(({label}) => label)
      ).toEqual(['Open the Problem', 'Add another'])
    })

    it('names the Problem that the server says holds the Title', async () => {
      answer(buildProblemTitleTaken('other-kitchen'), 409)
      await submitted

      expect(add.titleHolderId()).toBe('other-kitchen')
      expect(add.missingParts()).toBe('another Title')
    })

    it('says so when the form is closed, and then that it worked', async () => {
      fixture.destroy()
      await vi.advanceTimersByTimeAsync(0)
      expect(TestBed.inject(MessageService).message()?.text).toBe(
        'Still adding “Loud kitchen” …'
      )

      answer(KITCHEN, 201)

      expect(await readMessage()).toBe('“Loud kitchen” is added')
    })

    it('says after the form is closed that the Title is taken', async () => {
      fixture.destroy()
      answer(buildProblemTitleTaken('other-kitchen'), 409)

      expect(await readMessage()).toBe(
        '“Loud kitchen” was not added, because another Problem has this Title'
      )
    })

    it('says after the form is closed that the Problem was refused', async () => {
      fixture.destroy()
      answer({}, 400)

      expect(await readMessage()).toBe('“Loud kitchen” was not added')
    })

    it('says after the form is closed that nobody knows whether it worked', async () => {
      fixture.destroy()
      await loseTry()

      expect(await readMessage()).toBe(
        'Alexandria didn’t answer, so “Loud kitchen” may not be added. Look for it in your Problems before you add it again.'
      )
    })

    it('says after the next login that the end of the session kept a closed form’s Problem out', async () => {
      const keep = vi.spyOn(TestBed.inject(MessageService), 'keepForAfterLogin')
      fixture.destroy()
      TestBed.inject(SessionService).end()
      answer({}, 401)
      await submitted

      expect(keep).toHaveBeenCalledWith(
        '“Loud kitchen” was not added, because you were logged out'
      )
    })

    it('offers to log in and add when the end of the session interrupted it', async () => {
      TestBed.inject(SessionService).end()
      answer({}, 401)
      await submitted
      fixture.destroy()

      await openForm([])

      expect(add.refusal()).toEqual({kind: 'logged-out'})
    })

    it('carries a lost try over the login, so that it isn’t added twice', async () => {
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      // The Problem of the lost try is among the others by now.
      await openForm([KITCHEN])
      add.settleTitle()
      expect(add.titleHolderId()).toBeNull()

      submitted = submit(add.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/problems'), [KITCHEN])

      expect(await readMessage()).toBe('“Loud kitchen” is added')
    })

    it.each([
      {shared: 'statement', difference: {title: 'Quiet kitchen'}},
      {shared: 'Title', difference: {statement: 'It is never quiet'}}
    ])(
      'leaves only the Problem of the lost try out of the others after the login, not one that shares its $shared',
      async ({difference}) => {
        await loseTry()
        await submitted
        TestBed.inject(SessionService).end()
        fixture.destroy()
        await openForm([KITCHEN])
        expect(add.otherProblems()).toEqual([])

        TestBed.inject(SessionService).end()
        fixture.destroy()
        const someoneElses = {...KITCHEN, id: 'other-kitchen', ...difference}
        await openForm([someoneElses])

        expect(add.otherProblems()).toEqual([someoneElses])
      }
    )

    it('takes the Problem of a lost try for another one once it says that it was added', async () => {
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([KITCHEN])
      type({statement: 'Nobody can talk while cooking'})
      add.settleTitle()
      expect(add.titleHolderId()).toBeNull()

      submitted = submit(add.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/problems'), [KITCHEN])
      await submitted

      expect(add.refusal()?.kind).toBe('added-before-change')
      expect(add.otherProblems()).toEqual([KITCHEN])
      expect(add.titleHolderId()).toBe(KITCHEN.id)
    })

    it('says that a lost try was saved without what changed since, and keeps the text', async () => {
      await loseTry()
      await submitted
      expect(add.refusal()).toEqual({kind: 'unanswered'})

      type({title: 'Noisy kitchen'})
      submitted = submit(add.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/problems'), [KITCHEN])
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/problems'), [KITCHEN])
      flushResponse(http.expectOne('/api/ideas'), [])
      flushResponse(http.expectOne('/api/proposals?state=open'), [])
      await submitted

      expect(add.refusal()).toEqual({
        kind: 'added-before-change',
        problemId: KITCHEN.id,
        title: KITCHEN.title
      })
      expect(add.form().value().title).toBe('Noisy kitchen')
      // From now on it is a Problem like any other.
      await vi.advanceTimersByTimeAsync(0)
      type({title: KITCHEN.title})
      add.settleTitle()
      expect(add.titleHolderId()).toBe(KITCHEN.id)
    })
  })
})
