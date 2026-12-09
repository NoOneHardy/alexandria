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
  version: 1,
  problems: [],
  contributions: [
    {
      kind: 'captured',
      body: 'A kettle that remembers how each person takes tea',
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
})
