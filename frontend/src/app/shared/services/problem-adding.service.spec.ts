import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import type {ProblemAdding} from '../models/problem-adding'
import {ProblemsService} from './problems.service'
import {buildProblem} from '../testing/build-problem'
import {buildProblemTitleTaken} from '../testing/build-problem-title-taken'
import {flushResponse} from '../testing/flush-response'
import {settle} from '../testing/settle'
import {ProblemAddingService} from './problem-adding.service'

const TEA: CreateProblem = {
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it'
}
const SAVED_TEA = buildProblem({id: 'tea', ...TEA})
const KITCHEN = buildProblem({id: 'kitchen', title: 'Loud kitchen'})

describe('ProblemAddingService', () => {
  let adding: ProblemAdding
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    adding = TestBed.inject(ProblemAddingService).create({withIdea: false})
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    http.verify()
  })

  async function expectRequest(method: 'GET' | 'POST'): Promise<TestRequest> {
    await settle()
    return http.expectOne({method, url: '/api/problems'})
  }

  function loseAnswer(request: TestRequest): void {
    request.error(new ProgressEvent('error'))
  }

  // Leaves the first try without an answer, and without a way to find out
  // whether the Problem was saved.
  async function loseFirstTry(): Promise<void> {
    const firstTry = adding.add(TEA)
    loseAnswer(await expectRequest('POST'))
    loseAnswer(await expectRequest('GET'))
    await expect(firstTry).rejects.toThrow()
  }

  function refuseTitle(request: TestRequest, problemId: string): void {
    flushResponse(request, buildProblemTitleTaken(problemId), 409)
  }

  it('hands back the added Problem and tells the screen below of it', async () => {
    const outcome = adding.add(TEA)
    flushResponse(await expectRequest('POST'), SAVED_TEA, 201)

    expect(await outcome).toEqual({status: 'added', problem: SAVED_TEA})
    expect(TestBed.inject(ProblemsService).lastAdded()).toEqual({
      problem: SAVED_TEA,
      withIdea: false
    })
  })

  it('finds the Problem when only the answer was lost, and tells of it too', async () => {
    const outcome = adding.add(TEA)
    loseAnswer(await expectRequest('POST'))
    flushResponse(await expectRequest('GET'), [KITCHEN, SAVED_TEA])

    expect(await outcome).toEqual({status: 'added', problem: SAVED_TEA})
    expect(TestBed.inject(ProblemsService).lastAdded()).toEqual({
      problem: SAVED_TEA,
      withIdea: false
    })
  })

  it('finds the Problem of a lost try before it sends another one', async () => {
    await loseFirstTry()

    const retry = adding.add(TEA)
    flushResponse(await expectRequest('GET'), [SAVED_TEA])

    expect(await retry).toEqual({status: 'added', problem: SAVED_TEA})
  })

  it('sends nothing while it can’t find out what became of a lost try', async () => {
    await loseFirstTry()

    const retry = adding.add(TEA)
    const failed = expect(retry).rejects.toThrow()
    loseAnswer(await expectRequest('GET'))

    await failed
  })

  it('adds again when the lost try was not saved', async () => {
    await loseFirstTry()

    const retry = adding.add(TEA)
    flushResponse(await expectRequest('GET'), [KITCHEN])
    flushResponse(await expectRequest('POST'), SAVED_TEA, 201)

    expect(await retry).toEqual({status: 'added', problem: SAVED_TEA})
  })

  it('recognises its own Problem when it holds the Title of the retry', async () => {
    await loseFirstTry()

    const retry = adding.add(TEA)
    flushResponse(await expectRequest('GET'), [])
    refuseTitle(await expectRequest('POST'), SAVED_TEA.id)
    flushResponse(await expectRequest('GET'), [SAVED_TEA])

    expect(await retry).toEqual({status: 'added', problem: SAVED_TEA})
  })

  it('refuses the Title that another Problem took', async () => {
    await loseFirstTry()
    const other = {...SAVED_TEA, statement: 'Nobody makes tea'}

    const retry = adding.add(TEA)
    flushResponse(await expectRequest('GET'), [other])
    refuseTitle(await expectRequest('POST'), other.id)
    flushResponse(await expectRequest('GET'), [other])

    expect(await retry).toEqual({status: 'title-taken', holderId: other.id})
  })

  it('says so when the lost try was saved without later changes', async () => {
    await loseFirstTry()

    const retry = adding.add({...TEA, title: 'Lukewarm tea'})
    flushResponse(await expectRequest('GET'), [SAVED_TEA])

    expect(await retry).toEqual({
      status: 'added-before-change',
      problem: SAVED_TEA
    })
  })
})
