import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {ProblemsService} from './problems.service'

const PROBLEM_TITLE_TAKEN = {
  type: '/problems/problem-title-taken',
  title: 'Problem Title taken',
  status: 409,
  detail:
    'The Problem problem-1 already has the Title "Cold tea"; choose another',
  problemId: 'problem-1'
}

const KETTLE_PROBLEM = {
  id: 'problem-1',
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it',
  version: 1
}

describe('ProblemsService', () => {
  let problems: ProblemsService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    problems = TestBed.inject(ProblemsService)
    http = TestBed.inject(HttpTestingController)
  })

  it('lists the Problems matching a search', async () => {
    const listing = problems.list('cold')
    flushResponse(http.expectOne('/api/problems?search=cold'), [KETTLE_PROBLEM])

    expect(await listing).toEqual([KETTLE_PROBLEM])
  })

  it('lists every Problem without a search', async () => {
    const listing = problems.list('  ')
    flushResponse(http.expectOne('/api/problems'), [KETTLE_PROBLEM])

    expect(await listing).toEqual([KETTLE_PROBLEM])
  })

  it('creates a Problem', async () => {
    const input = {
      title: KETTLE_PROBLEM.title,
      statement: KETTLE_PROBLEM.statement
    }
    const creating = problems.create(input)
    const request = http.expectOne({method: 'POST', url: '/api/problems'})
    expect(request.request.body).toEqual(input)
    flushResponse(request, KETTLE_PROBLEM, 201)

    expect(await creating).toEqual({status: 'created'})
  })

  it('reports a Problem created with a taken Title as taken by the Problem holding it', async () => {
    const creating = problems.create({
      title: 'COLD TEA',
      statement: 'Kitchens get loud at tea time'
    })
    flushResponse(http.expectOne('/api/problems'), PROBLEM_TITLE_TAKEN, 409)

    expect(await creating).toEqual({
      status: 'title-taken',
      problemId: 'problem-1'
    })
  })

  it('renames the version of the Problem it read', async () => {
    const renaming = problems.rename(KETTLE_PROBLEM, 'Lukewarm tea')
    const request = http.expectOne({
      method: 'PUT',
      url: '/api/problems/problem-1/title'
    })
    expect(request.request.body).toEqual({title: 'Lukewarm tea', version: 1})
    const renamed = {...KETTLE_PROBLEM, title: 'Lukewarm tea', version: 2}
    flushResponse(request, renamed)

    expect(await renaming).toEqual({status: 'saved', value: renamed})
  })

  it('reports a rename to a taken Title as taken by the Problem holding it', async () => {
    const renaming = problems.rename({id: 'problem-2', version: 1}, 'Cold tea')
    flushResponse(
      http.expectOne('/api/problems/problem-2/title'),
      PROBLEM_TITLE_TAKEN,
      409
    )

    expect(await renaming).toEqual({
      status: 'title-taken',
      problemId: 'problem-1'
    })
  })

  it('reports a rename of a stale version as a conflict', async () => {
    const renaming = problems.rename(KETTLE_PROBLEM, 'Lukewarm tea')
    flushResponse(
      http.expectOne('/api/problems/problem-1/title'),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await renaming).toEqual({status: 'conflict'})
  })

  it('reads a Problem with its linked Ideas', async () => {
    const withIdeas = {...KETTLE_PROBLEM, linkedIdeas: []}
    const reading = problems.get('problem-1')
    flushResponse(http.expectOne('/api/problems/problem-1'), withIdeas)

    expect(await reading).toEqual(withIdeas)
  })

  it('saves a rewrite of the version it read', async () => {
    const rewriting = problems.rewrite(KETTLE_PROBLEM, 'Tea cools too fast')
    const request = http.expectOne({
      method: 'PUT',
      url: '/api/problems/problem-1'
    })
    expect(request.request.body).toEqual({
      statement: 'Tea cools too fast',
      version: 1
    })
    const rewritten = {
      ...KETTLE_PROBLEM,
      statement: 'Tea cools too fast',
      version: 2
    }
    flushResponse(request, rewritten)

    expect(await rewriting).toEqual({status: 'saved', value: rewritten})
  })

  it('reports a rewrite of a stale version as a conflict', async () => {
    const rewriting = problems.rewrite(KETTLE_PROBLEM, 'Tea cools too fast')
    flushResponse(
      http.expectOne('/api/problems/problem-1'),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await rewriting).toEqual({status: 'conflict'})
  })

  it('deletes a Problem', async () => {
    const deleting = problems.delete('problem-1')
    flushResponse(
      http.expectOne({method: 'DELETE', url: '/api/problems/problem-1'}),
      null,
      204
    )

    expect(await deleting).toBe('deleted')
  })

  it('reports a Problem that is still linked as not deleted', async () => {
    const deleting = problems.delete('problem-1')
    flushResponse(
      http.expectOne('/api/problems/problem-1'),
      {type: 'about:blank', title: 'Problem still linked', status: 409},
      409
    )

    expect(await deleting).toBe('still-linked')
  })
})
