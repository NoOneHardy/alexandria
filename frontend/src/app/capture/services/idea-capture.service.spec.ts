import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {flushResponse} from '../../shared/testing/flush-response'
import {settle} from '../../shared/testing/settle'
import {IdeaCaptureService} from './idea-capture.service'

const KETTLE: CaptureIdea = {
  title: 'Tea-minded kettle',
  coreStatement: 'A kettle that remembers how each person takes tea',
  ideaType: 'software',
  problemIds: [],
  questions: [],
  assumptions: []
}
const SAVED_KETTLE = buildIdea({
  id: 'kettle',
  title: KETTLE.title,
  coreStatement: KETTLE.coreStatement,
  contributions: [
    buildContribution({kind: 'captured', body: KETTLE.coreStatement})
  ]
})
const TEAPOT = buildIdea({id: 'teapot', title: 'Self-warming teapot'})

describe('IdeaCaptureService', () => {
  let capture: IdeaCaptureService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        IdeaCaptureService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    capture = TestBed.inject(IdeaCaptureService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    http.verify()
  })

  async function expectRequest(method: 'GET' | 'POST'): Promise<TestRequest> {
    await settle()
    return http.expectOne({method, url: '/api/ideas'})
  }

  function loseAnswer(request: TestRequest): void {
    request.error(new ProgressEvent('error'))
  }

  // Leaves the first try without an answer, and without a way to find out
  // whether the Idea was saved.
  async function loseFirstTry(): Promise<void> {
    const firstTry = capture.capture(KETTLE)
    loseAnswer(await expectRequest('POST'))
    loseAnswer(await expectRequest('GET'))
    await expect(firstTry).rejects.toThrow()
  }

  function refuseTitle(request: TestRequest, ideaId: string): void {
    flushResponse(
      request,
      {
        type: IDEA_TITLE_TAKEN_TYPE,
        title: 'Title taken',
        status: 409,
        detail: 'Choose another Title',
        ideaId
      },
      409
    )
  }

  it('hands back the captured Idea', async () => {
    const outcome = capture.capture(KETTLE)
    flushResponse(await expectRequest('POST'), SAVED_KETTLE, 201)

    expect(await outcome).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })

  it('finds the Idea when only the answer was lost', async () => {
    const outcome = capture.capture(KETTLE)
    loseAnswer(await expectRequest('POST'))
    flushResponse(await expectRequest('GET'), [TEAPOT, SAVED_KETTLE])

    expect(await outcome).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [TEAPOT, SAVED_KETTLE])
  })

  it('fails when the Idea was not saved', async () => {
    const outcome = capture.capture(KETTLE)
    loseAnswer(await expectRequest('POST'))
    const failed = expect(outcome).rejects.toThrow()
    flushResponse(await expectRequest('GET'), [TEAPOT])

    await failed
  })

  it('looks for the Idea after a server error, which may come after the save', async () => {
    const outcome = capture.capture(KETTLE)
    flushResponse(await expectRequest('POST'), null, 502)
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])

    expect(await outcome).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })

  it('does not look for an Idea that the server refused', async () => {
    const outcome = capture.capture(KETTLE)
    const failed = expect(outcome).rejects.toThrow()
    flushResponse(await expectRequest('POST'), null, 400)

    await failed
  })

  it('finds the Idea of a lost try before it sends another one', async () => {
    await loseFirstTry()

    const retry = capture.capture(KETTLE)
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])

    expect(await retry).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })

  it('sends nothing while it can’t find out what became of a lost try', async () => {
    await loseFirstTry()

    const retry = capture.capture(KETTLE)
    const failed = expect(retry).rejects.toThrow()
    loseAnswer(await expectRequest('GET'))

    await failed
  })

  it('captures again when the lost try was not saved', async () => {
    await loseFirstTry()

    const retry = capture.capture(KETTLE)
    flushResponse(await expectRequest('GET'), [TEAPOT])
    flushResponse(await expectRequest('POST'), SAVED_KETTLE, 201)

    expect(await retry).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })

  it('recognises its own Idea when it holds the Title of the retry', async () => {
    await loseFirstTry()

    const retry = capture.capture(KETTLE)
    flushResponse(await expectRequest('GET'), [])
    refuseTitle(await expectRequest('POST'), SAVED_KETTLE.id)
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])

    expect(await retry).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })

  it('says so when the lost try was saved without later changes, and captures the next time', async () => {
    await loseFirstTry()
    const renamed = {...KETTLE, title: 'Remembering kettle'}

    const retry = capture.capture(renamed)
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
    expect(await retry).toEqual({
      status: 'captured-before-change',
      idea: SAVED_KETTLE
    })
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])

    const second = capture.capture(renamed)
    const savedSecond = {...SAVED_KETTLE, id: 'second', title: renamed.title}
    flushResponse(await expectRequest('POST'), savedSecond, 201)
    expect(await second).toEqual({status: 'captured', idea: savedSecond})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE, savedSecond])
  })

  it.each([
    {
      other: 'with another Core Statement',
      idea: {...SAVED_KETTLE, coreStatement: 'A kettle that sings'}
    },
    {
      other: 'of another Idea Type',
      idea: {...SAVED_KETTLE, ideaType: 'business' as const}
    },
    {
      other: 'that an Agent captured',
      idea: {
        ...SAVED_KETTLE,
        contributions: [
          buildContribution({
            kind: 'captured',
            body: KETTLE.coreStatement,
            agentClientId: 'client-1',
            agentName: 'Claude'
          })
        ]
      }
    }
  ])('refuses the Title that an Idea $other took', async ({idea}) => {
    await loseFirstTry()

    const retry = capture.capture(KETTLE)
    flushResponse(await expectRequest('GET'), [idea])
    refuseTitle(await expectRequest('POST'), idea.id)
    flushResponse(await expectRequest('GET'), [idea])

    expect(await retry).toEqual({status: 'title-taken', holderId: idea.id})
  })

  it('takes up a lost try from before the session ended', async () => {
    capture.resumeAfter(KETTLE)

    const retry = capture.capture(KETTLE)
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])

    expect(await retry).toEqual({status: 'captured', idea: SAVED_KETTLE})
    flushResponse(await expectRequest('GET'), [SAVED_KETTLE])
  })
})
