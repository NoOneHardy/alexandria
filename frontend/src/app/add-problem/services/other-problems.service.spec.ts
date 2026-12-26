import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProblem} from '../../shared/testing/build-problem'
import {flushResponse} from '../../shared/testing/flush-response'
import {settle} from '../../shared/testing/settle'
import {OtherProblemsService} from './other-problems.service'

const TEA = buildProblem({id: 'tea'})

describe('OtherProblemsService', () => {
  let others: OtherProblemsService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OtherProblemsService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    others = TestBed.inject(OtherProblemsService)
    http = TestBed.inject(HttpTestingController)
  })

  it('keeps the newest load when an older one answers last', async () => {
    void others.load()
    const olderProblems = http.expectOne('/api/problems')
    const olderIdeas = http.expectOne('/api/ideas')
    const olderProposals = http.expectOne('/api/proposals?state=open')
    void others.load()
    flushResponse(http.expectOne('/api/problems'), [{...TEA, version: 2}])
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
    flushResponse(olderProblems, [TEA])
    flushResponse(olderIdeas, [])
    flushResponse(olderProposals, [])
    await settle()

    expect(others.problems().map(({version}) => version)).toEqual([2])
  })

  it('keeps the Problems it has when loading them again fails', async () => {
    void others.load()
    flushResponse(http.expectOne('/api/problems'), [TEA])
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
    const reload = others.load()
    flushResponse(http.expectOne('/api/problems'), null, 500)
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])

    expect(await reload).toBe(false)
    expect(others.state()).toBe('loaded')
    expect(others.problems()).toEqual([TEA])
  })
})
