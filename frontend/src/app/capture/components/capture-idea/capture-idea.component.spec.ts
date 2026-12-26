import {LiveAnnouncer} from '@angular/cdk/a11y'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest
} from '@angular/common/http/testing'
import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {ChosenLink} from '@alexandria/common/chosen-link-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {Problem} from '@alexandria/common/problem-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {CaptureForProblemService} from '../../../shared/services/capture-for-problem.service'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildProblem} from '../../../shared/testing/build-problem'
import {buildProblemTitleTaken} from '../../../shared/testing/build-problem-title-taken'
import {flushResponse} from '../../../shared/testing/flush-response'
import {stubIntersectionObserver} from '../../../shared/testing/stub-intersection-observer'
import {logIn} from '../../../shared/testing/log-in'
import type {CaptureRefusal} from '../../models/capture-refusal'
import type {TitleHolder} from '../../models/title-holder'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {ExistingProblemsService} from '../../services/existing-problems.service'
import {NewProblemService} from '../../services/new-problem.service'
import {RelatedIdeasService} from '../../services/related-ideas.service'
import {CaptureIdeaComponent} from './capture-idea.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Tea-minded kettle'})
const READY_DRAFT: CaptureIdeaDraft = {
  title: 'Self-warming teapot',
  coreStatement: 'A teapot that stays warm',
  ideaType: 'software',
  scale: null,
  problems: [],
  forProblemId: null,
  links: [],
  questions: [],
  assumptions: []
}
const TO_KETTLE: ChosenLink = {
  type: 'builds-on',
  linkedIdea: {id: KETTLE.id, title: KETTLE.title}
}
const TO_LAMP: ChosenLink = {
  type: 'conflicts-with',
  linkedIdea: {id: 'lamp', title: 'Bedtime lamp'}
}

const COLD_TEA: CreateProblem = {
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it'
}
const DARK_HALL: CreateProblem = {
  title: 'Dark hall',
  statement: 'Nobody finds the switch'
}
const SAVED_TEA = buildProblem({id: 'tea', ...COLD_TEA})
const SAVED_HALL = buildProblem({id: 'hall', ...DARK_HALL})

interface CaptureForm {
  form: FieldTree<CaptureIdeaDraft>
  draft: WritableSignal<CaptureIdeaDraft>
  titleHolder: Signal<TitleHolder | null>
  missingParts: Signal<string>
  laidParts: Signal<boolean[]>
  moreSummary: Signal<string>
  refusal: Signal<CaptureRefusal | null>
  forProblem: Signal<ChosenProblem | null>
  moreOpened: WritableSignal<boolean>
  settleTitle: () => void
  unlinkForProblem: (problemId: string) => void
}

describe('CaptureIdeaComponent', () => {
  let fixture: ComponentFixture<CaptureIdeaComponent>
  let capture: CaptureForm
  let http: HttpTestingController

  beforeEach(async () => {
    sessionStorage.clear()
    vi.useFakeTimers()
    stubIntersectionObserver()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{path: 'capture', outlet: 'sheet', children: []}])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    await openForm([KETTLE])
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function openForm(otherIdeas: Idea[]): Promise<void> {
    fixture = TestBed.createComponent(CaptureIdeaComponent)
    capture = fixture.componentInstance as unknown as CaptureForm
    flushResponse(http.expectOne('/api/ideas'), otherIdeas)
    await vi.advanceTimersByTimeAsync(0)
  }

  function listRelatedIds(): string[] {
    return fixture.componentRef.injector
      .get(RelatedIdeasService)
      .relatedIdeas()
      .map(({idea}) => idea.id)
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

  it('announces a taken Title only while the field was never left', () => {
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce')
    type({title: KETTLE.title})
    capture.settleTitle()
    TestBed.tick()
    expect(announce).toHaveBeenCalledExactlyOnceWith(
      'Another Idea already has this Title.'
    )

    type({title: 'Another one'})
    capture.form.title().markAsTouched()
    type({title: KETTLE.title})
    capture.settleTitle()
    TestBed.tick()
    expect(announce).toHaveBeenCalledOnce()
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
      problems: [
        {
          id: 'cold-tea',
          title: 'Tea gets cold',
          statement: 'Nobody drinks it',
          status: 'existing'
        }
      ],
      links: [TO_KETTLE]
    })

    expect(capture.moreSummary()).toBe(
      '1 Question, 2 Assumptions, Scale Large, 1 Problem, 1 Link'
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

  it('offers the Ideas captured in a row again after the session ended', async () => {
    const related = fixture.componentRef.injector.get(RelatedIdeasService)
    related.capturedBefore.set([KETTLE.id])
    fixture.destroy()

    await openForm([KETTLE])

    expect(listRelatedIds()).toEqual([KETTLE.id])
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

    const TITLE_TAKEN = {
      type: IDEA_TITLE_TAKEN_TYPE,
      title: 'Title taken',
      status: 409,
      detail: 'Choose another Title',
      ideaId: 'other-teapot'
    }

    describe('with Links', () => {
      const LINKS_URL = `/api/ideas/${TEAPOT.id}/links`

      beforeEach(async () => {
        answer({}, 400)
        await submitted
        type({links: [TO_KETTLE, TO_LAMP]})
        submitted = submit(capture.form)
        await vi.advanceTimersByTimeAsync(0)
        answer(TEAPOT, 201)
        await vi.advanceTimersByTimeAsync(0)
      })

      async function answerLink(
        {type, linkedIdea}: ChosenLink,
        status: number
      ): Promise<void> {
        const request = http.expectOne(LINKS_URL)
        expect(request.request.body).toMatchObject({
          type,
          linkedIdeaId: linkedIdea.id
        })
        flushResponse(request, status === 200 ? TEAPOT : {}, status)
        await vi.advanceTimersByTimeAsync(0)
        if (status === 200) return
        flushResponse(http.expectOne(`/api/ideas/${TEAPOT.id}`), TEAPOT)
        await vi.advanceTimersByTimeAsync(0)
      }

      function takeAction(label: string): void {
        const action = TestBed.inject(MessageService)
          .message()
          ?.actions?.find((offered) => offered.label === label)
        if (action === undefined) throw new Error(`No action “${label}”`)
        action.run()
      }

      it('says how many Links the new Idea has', async () => {
        await answerLink(TO_KETTLE, 200)
        await answerLink(TO_LAMP, 200)

        expect(await readMessage()).toBe(
          '“Self-warming teapot” is captured as a Spark with 2 Links'
        )
      })

      it('names the Link that failed and tries only that one again, until it works', async () => {
        const notLinked =
          '“Self-warming teapot” is captured, but not linked to “Bedtime lamp”'
        await answerLink(TO_KETTLE, 200)
        await answerLink(TO_LAMP, 500)
        expect(await readMessage()).toBe(notLinked)
        expect(TestBed.inject(MessageService).message()?.stays).toBe(true)

        takeAction('Try to link again')
        await answerLink(TO_LAMP, 500)
        expect(await readMessage()).toBe(notLinked)

        takeAction('Try to link again')
        await answerLink(TO_LAMP, 200)
        expect(await readMessage()).toBe('“Self-warming teapot” is linked')
      })

      it('leaves a Link that the second try saved out of the third', async () => {
        await answerLink(TO_KETTLE, 500)
        await answerLink(TO_LAMP, 500)
        expect(await readMessage()).toBe(
          '“Self-warming teapot” is captured, but not linked to “Tea-minded kettle” and “Bedtime lamp”'
        )

        takeAction('Try to link again')
        await answerLink(TO_KETTLE, 200)
        await answerLink(TO_LAMP, 500)
        expect(await readMessage()).toBe(
          '“Self-warming teapot” is captured, but not linked to “Bedtime lamp”'
        )

        takeAction('Try to link again')
        await answerLink(TO_LAMP, 200)
        expect(await readMessage()).toBe('“Self-warming teapot” is linked')
      })

      it('keeps what isn’t linked for after the next login, but not the text that is captured', async () => {
        const keep = vi.spyOn(
          TestBed.inject(MessageService),
          'keepForAfterLogin'
        )
        await answerLink(TO_KETTLE, 200)
        TestBed.inject(SessionService).end()
        fixture.destroy()
        await answerLink(TO_LAMP, 401)
        await submitted

        expect(keep).toHaveBeenCalledWith(
          '“Self-warming teapot” is captured, but not linked to “Bedtime lamp”'
        )
        // The list of Ideas is read again after the capture and the Links.
        http.match('/api/ideas')
        await openForm([])
        expect(capture.form().value().title).toBe('')
      })
    })

    it('offers the last two Ideas captured in a row to the form that "Capture another" opens, once', async () => {
      // What the app does at its start: following Back.
      TestBed.inject(Router).setUpLocationChangeListener()
      const continueWith = async (
        ideaId: string,
        otherIdeas: Idea[]
      ): Promise<string[]> => {
        answer({...TEAPOT, id: ideaId}, 201)
        await submitted
        await vi.advanceTimersByTimeAsync(0)
        TestBed.inject(MessageService)
          .message()
          ?.actions?.find(({label}) => label === 'Capture another')
          ?.run()
        await vi.advanceTimersByTimeAsync(0)
        // The forms here aren't built by the router, so its sheet is closed.
        const closed = TestBed.inject(SheetService).close()
        await vi.advanceTimersByTimeAsync(0)
        await closed
        http.match('/api/ideas')
        fixture.destroy()
        await openForm(otherIdeas)
        return listRelatedIds()
      }
      const others = ['first', 'second', 'third'].map((id) => buildIdea({id}))

      expect(await continueWith('first', others)).toEqual(['first'])
      type(READY_DRAFT)
      submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      expect(await continueWith('second', others)).toEqual(['second', 'first'])
      type(READY_DRAFT)
      submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      expect(await continueWith('third', others)).toEqual(['third', 'second'])

      fixture.destroy()
      await openForm(others)
      expect(listRelatedIds()).toEqual([])
    })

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
      await loseTry()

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
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      // The Idea of the lost try is among the others by now.
      await openForm([TEAPOT])
      capture.settleTitle()
      expect(capture.titleHolder()).toBeNull()

      const retried = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
      await retried
      await vi.advanceTimersByTimeAsync(0)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark'
      )
    })

    it('leaves only the Idea of the lost try out of the others after the login', async () => {
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([TEAPOT])
      expect(listRelatedIds()).toEqual([])

      TestBed.inject(SessionService).end()
      fixture.destroy()
      const someoneElses = {
        ...TEAPOT,
        id: 'other-teapot',
        coreStatement: 'A teapot that whistles'
      }
      await openForm([someoneElses])
      capture.settleTitle()

      expect(capture.titleHolder()?.ideaId).toBe(someoneElses.id)
      expect(listRelatedIds()).toEqual([someoneElses.id])
    })

    it('takes the Idea of a lost try for another one once it says that it was captured', async () => {
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([TEAPOT])
      type({coreStatement: 'A teapot that never gets cold'})
      capture.settleTitle()
      expect(capture.titleHolder()).toBeNull()

      const retried = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
      await retried

      expect(capture.refusal()?.kind).toBe('captured-before-change')
      expect(capture.titleHolder()?.ideaId).toBe(TEAPOT.id)
      expect(capture.missingParts()).toBe('another Title')
    })

    it('never takes the Idea of a lost try for another one while its Links are added', async () => {
      answer({}, 400)
      await submitted
      type({links: [TO_KETTLE]})
      submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      await loseTry()
      await submitted
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([TEAPOT])

      void submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
      await vi.advanceTimersByTimeAsync(0)

      http.expectOne(`/api/ideas/${TEAPOT.id}/links`)
      expect(capture.titleHolder()).toBeNull()
      expect(listRelatedIds()).toEqual([])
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

    it.each([
      {links: [], withoutLinks: false},
      {links: [TO_KETTLE], withoutLinks: true}
    ])(
      'says that a lost try was saved without what changed since, its Links included: $withoutLinks',
      async ({links, withoutLinks}) => {
        await loseTry()
        await submitted
        expect(capture.refusal()).toEqual({kind: 'unanswered'})

        type({title: 'Teapot that stays warm', links})
        const retried = submit(capture.form)
        await vi.advanceTimersByTimeAsync(0)
        flushResponse(http.expectOne('/api/ideas'), [TEAPOT])
        await retried

        expect(capture.refusal()).toEqual({
          kind: 'captured-before-change',
          ideaId: TEAPOT.id,
          title: TEAPOT.title,
          withoutLinks
        })
        expect(capture.form().value().title).toBe('Teapot that stays warm')
      }
    )
  })

  describe('for a Problem', () => {
    const CAPTURED = buildIdea({id: 'teapot', title: READY_DRAFT.title})

    beforeEach(async () => {
      // What the app does at its start: following Back.
      TestBed.inject(Router).setUpLocationChangeListener()
      await logIn()
      fixture.destroy()
      await openFor(SAVED_TEA)
    })

    async function openFor(problem: Problem): Promise<void> {
      void TestBed.inject(CaptureForProblemService).open(problem)
      await openForm([])
    }

    async function captureIdea(): Promise<string[]> {
      type({title: READY_DRAFT.title, coreStatement: 'x', ideaType: 'other'})
      const submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
      const request = http.expectOne({method: 'POST', url: '/api/ideas'})
      const {problemIds} = request.request.body as {problemIds: string[]}
      flushResponse(request, CAPTURED, 201)
      await vi.advanceTimersByTimeAsync(0)
      await submitted
      return problemIds
    }

    function listActions(): string[] {
      const {actions = []} = TestBed.inject(MessageService).message() ?? {}
      return actions.map(({label}) => label)
    }

    it('links the Idea to it without naming it among what "Add more" holds, once', async () => {
      expect(capture.moreSummary()).toBe('')
      expect(await captureIdea()).toEqual([SAVED_TEA.id])

      http.match('/api/ideas')
      fixture.destroy()
      await openForm([])
      expect(capture.draft().problems).toEqual([])
    })

    it('offers another one for the same Problem', async () => {
      await captureIdea()
      await TestBed.inject(SheetService).close()
      await vi.advanceTimersByTimeAsync(0)
      expect(listActions()).toEqual([
        'Open the Idea',
        'Capture another for this Problem'
      ])

      TestBed.inject(MessageService).message()?.actions?.at(1)?.run()
      http.match('/api/ideas')
      fixture.destroy()
      await openForm([])
      expect(capture.draft().problems).toEqual([
        expect.objectContaining({id: SAVED_TEA.id})
      ])
    })

    it('links nothing and offers nothing for it once it is taken off', async () => {
      capture.unlinkForProblem(SAVED_TEA.id)

      expect(await captureIdea()).toEqual([])
      expect(capture.forProblem()).toBeNull()
    })
  })

  describe('with new Problems', () => {
    const CAPTURED = buildIdea({id: 'teapot', title: READY_DRAFT.title})
    let newProblem: NewProblemService
    let submitted: Promise<boolean>

    beforeEach(async () => {
      // jsdom has none.
      Element.prototype.scrollIntoView = vi.fn()
      await logIn()
      type(READY_DRAFT)
      takeServices()
    })

    // Each form has its own.
    function takeServices(): void {
      newProblem = fixture.componentRef.injector.get(NewProblemService)
    }

    function write({title, statement}: CreateProblem): void {
      newProblem.write(title)
      newProblem.form.statement().value.set(statement)
    }

    function linkNew(problem: CreateProblem): void {
      write(problem)
      expect(newProblem.keep()).toBe(true)
    }

    function changeNew(text: CreateProblem, {keeps} = {keeps: true}): void {
      const [problem] = fixture.componentRef.injector
        .get(CaptureDraftService)
        .newProblems()
      if (problem === undefined) throw new Error('No new Problem')
      newProblem.change({...problem, ...text})
      if (keeps) expect(newProblem.keep()).toBe(true)
    }

    function listLinked(): {title: string; status: string}[] {
      return fixture.componentRef.injector
        .get(CaptureDraftService)
        .problems()
        .map(({title, status}) => ({title, status}))
    }

    async function pressCapture(): Promise<void> {
      submitted = submit(capture.form)
      await vi.advanceTimersByTimeAsync(0)
    }

    // The part with the Problems loads them too when it opens.
    async function answerProblemLists(problems: Problem[]): Promise<void> {
      const lists = http.match({method: 'GET', url: '/api/problems'})
      expect(lists).not.toHaveLength(0)
      for (const list of lists) flushResponse(list, problems)
      await vi.advanceTimersByTimeAsync(0)
    }

    function expectPost(url: string): TestRequest {
      return http.expectOne({method: 'POST', url})
    }

    async function answerProblem(
      input: CreateProblem,
      body: object,
      status = 201
    ): Promise<void> {
      const request = expectPost('/api/problems')
      expect(request.request.body).toEqual(input)
      flushResponse(request, body, status)
      await vi.advanceTimersByTimeAsync(0)
    }

    async function answerIdea(
      problemIds: string[],
      body: object,
      status = 201
    ): Promise<void> {
      const request = expectPost('/api/ideas')
      expect(request.request.body).toMatchObject({problemIds})
      flushResponse(request, body, status)
      await vi.advanceTimersByTimeAsync(0)
    }

    async function loseProblemAnswer(): Promise<void> {
      expectPost('/api/problems').error(new ProgressEvent('error'))
      await vi.advanceTimersByTimeAsync(0)
      http
        .expectOne({method: 'GET', url: '/api/problems'})
        .error(new ProgressEvent('error'))
      await submitted
    }

    async function readMessage(): Promise<string | undefined> {
      await submitted
      await vi.advanceTimersByTimeAsync(0)
      return TestBed.inject(MessageService).message()?.text
    }

    it('adds each of them first and then captures the Idea with all', async () => {
      linkNew(COLD_TEA)
      linkNew(DARK_HALL)
      http.expectNone('/api/problems')

      await pressCapture()
      http.expectNone({method: 'POST', url: '/api/ideas'})
      await answerProblem(COLD_TEA, SAVED_TEA)
      http.expectNone({method: 'POST', url: '/api/ideas'})
      await answerProblem(DARK_HALL, SAVED_HALL)
      await answerIdea(['tea', 'hall'], CAPTURED)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark, and “Cold tea” and “Dark hall” are added'
      )
    })

    it('links the Problem already added when capturing failed and is tried again', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await answerProblem(COLD_TEA, SAVED_TEA)
      await answerIdea(['tea'], {}, 400)
      await submitted
      expect(capture.refusal()).toEqual({kind: 'problems-added', count: 1})
      expect(listLinked()).toEqual([{title: 'Cold tea', status: 'added'}])

      await pressCapture()
      http.expectNone('/api/problems')
      await answerIdea(['tea'], CAPTURED)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark, and “Cold tea” is added'
      )
    })

    it('captures nothing without a Problem that was not added, and goes on with that one', async () => {
      linkNew(COLD_TEA)
      linkNew(DARK_HALL)
      await pressCapture()
      await answerProblem(COLD_TEA, SAVED_TEA)
      await answerProblem(DARK_HALL, {}, 400)
      await submitted
      http.expectNone({method: 'POST', url: '/api/ideas'})
      expect(capture.refusal()).toEqual({
        kind: 'problem-failed',
        title: 'Dark hall',
        added: ', but “Cold tea” is added'
      })

      await pressCapture()
      await answerProblem(DARK_HALL, SAVED_HALL)
      await answerIdea(['tea', 'hall'], CAPTURED)
      await submitted
    })

    it('looks for a Problem whose answer was lost before it adds it again', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      expect(capture.refusal()).toEqual({
        kind: 'problem-unanswered',
        title: 'Cold tea'
      })

      await pressCapture()
      http.expectNone({method: 'POST', url: '/api/problems'})
      flushResponse(http.expectOne('/api/problems'), [SAVED_TEA])
      await vi.advanceTimersByTimeAsync(0)
      await answerIdea(['tea'], CAPTURED)
      await submitted
    })

    it('says that a lost try added the Problem before a change, and adds the change as a second one', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      const lukewarm = {...COLD_TEA, title: 'Lukewarm tea'}
      changeNew(lukewarm)

      await pressCapture()
      flushResponse(http.expectOne('/api/problems'), [SAVED_TEA])
      await submitted
      http.expectNone({method: 'POST', url: '/api/ideas'})
      expect(capture.refusal()).toEqual({
        kind: 'problem-added-before-change',
        problemId: 'tea',
        title: 'Cold tea',
        titleStays: false
      })
      await answerProblemLists([SAVED_TEA])

      await pressCapture()
      await answerProblem(lukewarm, buildProblem({id: 'lukewarm', ...lukewarm}))
      await answerIdea(['lukewarm'], CAPTURED)
      await submitted
    })

    it('opens a Problem again that a lost try added before its statement changed', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      changeNew({...COLD_TEA, statement: 'Nobody drinks it cold'})

      await pressCapture()
      await answerProblemLists([SAVED_TEA])
      await submitted
      await answerProblemLists([SAVED_TEA])
      expect(capture.refusal()).toMatchObject({titleStays: true})
      expect(newProblem.titleHolder()).toEqual(SAVED_TEA)

      newProblem.linkInstead(SAVED_TEA)
      await pressCapture()
      await answerIdea(['tea'], CAPTURED)
      await submitted
    })

    it('doesn’t count what its own lost try saved as another Problem', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      capture.moreOpened.set(true)
      TestBed.tick()
      await answerProblemLists([SAVED_TEA, SAVED_HALL])
      expect(
        fixture.componentRef.injector.get(ExistingProblemsService).linkable()
      ).toEqual([SAVED_HALL])
      changeNew(COLD_TEA, {keeps: false})
      newProblem.settleTitle()

      expect(newProblem.titleTaken()).toBe(false)
    })

    it('opens a Problem again whose Title was taken meanwhile, and captures nothing', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await answerProblem(COLD_TEA, buildProblemTitleTaken('other-tea'), 409)
      await submitted
      const other = buildProblem({id: 'other-tea', title: 'COLD TEA'})
      await answerProblemLists([other])

      http.expectNone({method: 'POST', url: '/api/ideas'})
      expect(newProblem.opened()).toBe(true)
      expect(newProblem.titleTaken()).toBe(true)
      expect(newProblem.titleHolder()).toEqual(other)
      expect(newProblem.keep()).toBe(false)
    })

    it('waits until someone continues or discards an unfinished Problem', async () => {
      write(COLD_TEA)
      newProblem.leave()

      await pressCapture()
      await submitted
      http.expectNone({method: 'POST', url: '/api/problems'})
      http.expectNone({method: 'POST', url: '/api/ideas'})
      expect(newProblem.decisionMissing()).toBe(true)

      newProblem.discardUnfinished()
      await pressCapture()
      await answerIdea([], CAPTURED)
      await submitted
    })

    it('waits for a Problem with errors, links a complete one and drops an empty one', async () => {
      write({...COLD_TEA, statement: ''})
      await pressCapture()
      await submitted
      http.expectNone({method: 'POST', url: '/api/problems'})
      http.expectNone({method: 'POST', url: '/api/ideas'})
      expect(newProblem.form.statement().touched()).toBe(true)

      newProblem.form.statement().value.set(COLD_TEA.statement)
      await pressCapture()
      await answerProblem(COLD_TEA, SAVED_TEA)
      await answerIdea(['tea'], {}, 400)
      await submitted

      newProblem.write('')
      await pressCapture()
      expect(newProblem.opened()).toBe(false)
      await answerIdea(['tea'], CAPTURED)
      await submitted
    })

    it('goes on once the form is closed, and names the Problem that was added without its Idea', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      fixture.destroy()
      await answerProblem(COLD_TEA, SAVED_TEA)
      await answerIdea(['tea'], {}, 400)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” was not captured, but “Cold tea” is added'
      )
    })

    it('says after the form is closed that nobody knows whether a Problem is added', async () => {
      linkNew(COLD_TEA)
      linkNew(DARK_HALL)
      await pressCapture()
      fixture.destroy()
      await answerProblem(COLD_TEA, SAVED_TEA)
      await loseProblemAnswer()

      expect(await readMessage()).toBe(
        'Alexandria didn’t answer, so “Dark hall” may not be added, and “Self-warming teapot” was not captured, but “Cold tea” is added'
      )
    })

    it('links what a lost try added before a change once the form is closed', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      changeNew({...COLD_TEA, title: 'Lukewarm tea'})
      await pressCapture()
      fixture.destroy()
      await answerProblemLists([SAVED_TEA])
      await answerIdea(['tea'], CAPTURED)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” is captured as a Spark, and “Cold tea” is added'
      )
    })

    it('still changes the same Problem after the session ended', async () => {
      linkNew(COLD_TEA)
      changeNew({...COLD_TEA, title: 'Lukewarm tea'}, {keeps: false})
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([])
      takeServices()

      expect(newProblem.text().title).toBe('Lukewarm tea')
      expect(newProblem.keep()).toBe(true)
      expect(listLinked()).toEqual([{title: 'Lukewarm tea', status: 'new'}])
    })

    it('says after the form is closed that another Problem took the Title', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      fixture.destroy()
      await answerProblem(COLD_TEA, buildProblemTitleTaken('other-tea'), 409)

      expect(await readMessage()).toBe(
        '“Self-warming teapot” was not captured, because another Problem has the Title “Cold tea”'
      )
    })

    it('has them again after the session ended, with the one being written, and adds none twice', async () => {
      linkNew(COLD_TEA)
      await pressCapture()
      await loseProblemAnswer()
      write(DARK_HALL)
      newProblem.leave()
      TestBed.inject(SessionService).end()
      fixture.destroy()
      await openForm([])
      takeServices()

      expect(listLinked()).toEqual([{title: 'Cold tea', status: 'new'}])
      expect(newProblem.unfinished()).toEqual(DARK_HALL)

      newProblem.discardUnfinished()
      await pressCapture()
      http.expectNone({method: 'POST', url: '/api/problems'})
      await answerProblemLists([SAVED_TEA])
      await answerIdea(['tea'], CAPTURED)
      await submitted
    })
  })
})
