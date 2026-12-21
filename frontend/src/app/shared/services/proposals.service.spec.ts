import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {buildProposal} from '../testing/build-proposal'
import {ProposalsService} from './proposals.service'

const PROPOSAL = buildProposal({id: 'proposal-1'})
const STALE_REFUSAL = {
  type: 'about:blank',
  title: 'Proposal stale',
  status: 409
}

describe('ProposalsService', () => {
  let service: ProposalsService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    service = TestBed.inject(ProposalsService)
    http = TestBed.inject(HttpTestingController)
  })

  it('lists the open Proposals of every Idea', async () => {
    const listing = service.listOpen()
    const request = http.expectOne('/api/proposals?state=open')
    flushResponse(request, [PROPOSAL])

    expect(request.request.method).toBe('GET')
    expect(await listing).toEqual([PROPOSAL])
  })

  it('lists the open Proposals of an Idea', async () => {
    const listing = service.listOpenForIdea('idea-1')
    flushResponse(http.expectOne('/api/ideas/idea-1/proposals'), [PROPOSAL])

    expect(await listing).toEqual([PROPOSAL])
  })

  it('approves a Proposal as it is', async () => {
    const approved = buildProposal({id: PROPOSAL.id, state: 'approved'})

    const approving = service.approve(PROPOSAL.id, {})
    const request = http.expectOne('/api/proposals/proposal-1/approve')
    flushResponse(request, approved)

    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({})
    expect(await approving).toEqual({status: 'saved', value: approved})
  })

  it('approves a Proposal with an edited Core Statement', async () => {
    const approving = service.approve(PROPOSAL.id, {
      coreStatement: 'A kettle that knows your tea'
    })
    const request = http.expectOne('/api/proposals/proposal-1/approve')
    flushResponse(request, PROPOSAL)
    await approving

    expect(request.request.body).toEqual({
      coreStatement: 'A kettle that knows your tea'
    })
  })

  it('reports the Title of a Merge that another Idea holds as taken', async () => {
    const approving = service.approve(PROPOSAL.id, {title: 'Warm tea set'})
    const request = http.expectOne('/api/proposals/proposal-1/approve')
    flushResponse(
      request,
      {
        type: IDEA_TITLE_TAKEN_TYPE,
        title: 'Title taken',
        status: 409,
        ideaId: 'idea-3'
      },
      409
    )

    expect(request.request.body).toEqual({title: 'Warm tea set'})
    expect(await approving).toEqual({status: 'title-taken', holderId: 'idea-3'})
  })

  it('rejects a Proposal with a reason', async () => {
    const rejected = buildProposal({id: PROPOSAL.id, state: 'rejected'})

    const rejecting = service.reject(PROPOSAL.id, {
      rejectionReason: 'Remembering is the point of it'
    })
    const request = http.expectOne('/api/proposals/proposal-1/reject')
    flushResponse(request, rejected)

    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({
      rejectionReason: 'Remembering is the point of it'
    })
    expect(await rejecting).toEqual({status: 'saved', value: rejected})
  })

  it('reports a Proposal that can no longer be decided as a conflict', async () => {
    const approving = service.approve(PROPOSAL.id, {})
    flushResponse(
      http.expectOne('/api/proposals/proposal-1/approve'),
      STALE_REFUSAL,
      409
    )

    expect(await approving).toEqual({status: 'conflict'})
  })
})
