import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../shared/testing/flush-response'
import {IdeasService} from './ideas.service'

const SAVED_IDEA = {
  id: 'idea-1',
  coreStatement: 'A kettle that remembers how each person takes tea',
  ideaType: 'software',
  stage: 'spark',
  missingRequirements: ['problem'],
  version: 1,
  problems: [],
  questions: [],
  contributions: [
    {
      kind: 'captured',
      body: 'A kettle that remembers how each person takes tea',
      questionId: null,
      accountId: 'account-1',
      agentClientId: null
    }
  ]
}

describe('IdeasService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
  })

  it('holds the Ideas the list endpoint returns', async () => {
    const ideas = TestBed.inject(IdeasService)
    const loading = ideas.load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      [SAVED_IDEA]
    )
    await loading

    expect(ideas.ideas()).toEqual([SAVED_IDEA])
  })

  it('adds a captured Idea after the ones already held', async () => {
    const ideas = TestBed.inject(IdeasService)
    const loading = ideas.load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      [SAVED_IDEA]
    )
    await loading

    const capturing = ideas.capture({
      coreStatement: 'A stray thought about rain',
      ideaType: 'other',
      problemIds: [],
      questions: [],
      assumptions: []
    })
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas'
    })
    expect(request.request.body).toEqual({
      coreStatement: 'A stray thought about rain',
      ideaType: 'other',
      problemIds: [],
      questions: [],
      assumptions: []
    })
    flushResponse(request, {...SAVED_IDEA, id: 'idea-2', stage: null})
    await capturing

    expect(ideas.ideas().map((idea) => idea.id)).toEqual(['idea-1', 'idea-2'])
  })

  it('reads one Idea', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reading = ideas.get('idea-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas/idea-1'),
      SAVED_IDEA
    )

    expect(await reading).toEqual(SAVED_IDEA)
  })

  it('links a Problem to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const linking = ideas.linkProblem({id: 'idea-1', version: 1}, 'problem-1')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/problems/problem-1'
    })
    expect(request.request.body).toEqual({version: 1})
    const linked = {
      ...SAVED_IDEA,
      version: 2,
      problems: [{id: 'problem-1', statement: 'Tea goes cold'}]
    }
    flushResponse(request, linked)

    expect(await linking).toEqual({status: 'saved', value: linked})
  })

  it('unlinks a Problem from the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const unlinking = ideas.unlinkProblem(
      {id: 'idea-1', version: 2},
      'problem-1'
    )
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1/problems/problem-1?version=2'
      }),
      {...SAVED_IDEA, version: 3}
    )

    expect(await unlinking).toEqual({
      status: 'saved',
      value: {...SAVED_IDEA, version: 3}
    })
  })

  it('moves the version of the Idea it read to another stage', async () => {
    const ideas = TestBed.inject(IdeasService)
    const moving = ideas.moveStage({id: 'idea-1', version: 2}, 'explored')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/stage'
    })
    expect(request.request.body).toEqual({stage: 'explored', version: 2})
    const explored = {...SAVED_IDEA, stage: 'explored', version: 3}
    flushResponse(request, explored)

    expect(await moving).toEqual({status: 'saved', value: explored})
  })

  it('reports a link to a stale version as a conflict', async () => {
    const ideas = TestBed.inject(IdeasService)
    const linking = ideas.linkProblem({id: 'idea-1', version: 1}, 'problem-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/ideas/idea-1/problems/problem-1'
      ),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await linking).toEqual({status: 'conflict'})
  })
})
