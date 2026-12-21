import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {SaveResult} from '../../../shared/models/save-result'
import type {DecisionRefusal} from '../../models/decision-refusal'
import {OpenProposalsComponent} from './open-proposals.component'

const KETTLE_PROPOSAL = buildProposal({id: 'proposal-1', ideaId: 'kettle'})
const TEAPOT_PROPOSAL = buildProposal({id: 'proposal-2', ideaId: 'teapot'})
const MERGE_PROPOSAL = buildMergeProposal({id: 'proposal-3'})
const OPEN_PROPOSALS_URL = '/api/proposals?state=open'
const STALE_REFUSAL = {
  type: 'about:blank',
  title: 'Proposal stale',
  status: 409
}

interface OpenProposals {
  proposals: Signal<Proposal[] | null>
  loadFailed: Signal<boolean>
  refreshFailed: Signal<boolean>
  decisionRefusal: Signal<DecisionRefusal | null>
  approveProposal: (approval: ApproveProposal) => Promise<SaveResult>
  rejectProposal: (rejection: RejectProposal) => Promise<boolean>
}

describe('OpenProposalsComponent', () => {
  let page: OpenProposals
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    page = TestBed.createComponent(OpenProposalsComponent)
      .componentInstance as unknown as OpenProposals
    http = TestBed.inject(HttpTestingController)
  })

  async function answerLoad(proposals: Proposal[]): Promise<void> {
    flushResponse(http.expectOne(OPEN_PROPOSALS_URL), proposals)
    await settle()
  }

  it('shows nothing until the open Proposals are loaded', async () => {
    expect(page.proposals()).toBeNull()

    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])

    expect(page.proposals()).toEqual([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])
  })

  it('says when the open Proposals could not be loaded', async () => {
    flushResponse(http.expectOne(OPEN_PROPOSALS_URL), null, 500)
    await settle()

    expect(page.loadFailed()).toBe(true)
  })

  it('lets the Proposals that an approval turned stale leave too', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL, MERGE_PROPOSAL])

    const approving = page.approveProposal({proposalId: MERGE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${MERGE_PROPOSAL.id}/approve`),
      {...MERGE_PROPOSAL, state: 'approved'}
    )
    expect(await approving).toBe('saved')
    expect(page.proposals()).toEqual([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])

    await answerLoad([TEAPOT_PROPOSAL])
    expect(page.proposals()).toEqual([TEAPOT_PROPOSAL])
  })

  it('keeps a Proposal decided while the list was read again away', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])
    const approving = page.approveProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/approve`),
      {...KETTLE_PROPOSAL, state: 'approved'}
    )
    await approving
    const rejecting = page.rejectProposal({proposalId: TEAPOT_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${TEAPOT_PROPOSAL.id}/reject`),
      {...TEAPOT_PROPOSAL, state: 'rejected'}
    )
    await rejecting

    await answerLoad([TEAPOT_PROPOSAL])

    expect(page.proposals()).toEqual([])
  })

  it('keeps the other Proposals and says so when they cannot be read again after an approval', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])
    const approving = page.approveProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/approve`),
      {...KETTLE_PROPOSAL, state: 'approved'}
    )
    await approving

    flushResponse(http.expectOne(OPEN_PROPOSALS_URL), null, 500)
    await settle()

    expect(page.refreshFailed()).toBe(true)
    expect(page.loadFailed()).toBe(false)
    expect(page.proposals()).toEqual([TEAPOT_PROPOSAL])
  })

  it('keeps a Merge Proposal whose Title was taken and leaves the refusal to its form', async () => {
    await answerLoad([MERGE_PROPOSAL])

    const approving = page.approveProposal({proposalId: MERGE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${MERGE_PROPOSAL.id}/approve`),
      {
        type: IDEA_TITLE_TAKEN_TYPE,
        title: 'Title taken',
        status: 409,
        ideaId: 'holder'
      },
      409
    )

    expect(await approving).toBe('title-taken')
    expect(page.decisionRefusal()).toBeNull()
    expect(page.proposals()).toEqual([MERGE_PROPOSAL])
  })

  it('lets an approved Proposal leave', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])

    const approving = page.approveProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/approve`),
      {...KETTLE_PROPOSAL, state: 'approved'}
    )

    expect(await approving).toBe('saved')
    expect(page.proposals()).toEqual([TEAPOT_PROPOSAL])
    expect(page.decisionRefusal()).toBeNull()
  })

  it('lets a rejected Proposal leave, with the reason sent', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])

    const rejecting = page.rejectProposal({
      proposalId: TEAPOT_PROPOSAL.id,
      rejectionReason: 'Remembering is the point of it'
    })
    const request = http.expectOne(
      `/api/proposals/${TEAPOT_PROPOSAL.id}/reject`
    )
    flushResponse(request, {...TEAPOT_PROPOSAL, state: 'rejected'})

    expect(await rejecting).toBe(true)
    expect(request.request.body).toEqual({
      rejectionReason: 'Remembering is the point of it'
    })
    expect(page.proposals()).toEqual([KETTLE_PROPOSAL])
  })

  it('says a Proposal was overtaken and loads the open ones again', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])

    const approving = page.approveProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/approve`),
      STALE_REFUSAL,
      409
    )
    await settle()
    await answerLoad([TEAPOT_PROPOSAL])

    expect(await approving).toBe('not-saved')
    expect(page.decisionRefusal()).toBe('overtaken')
    expect(page.proposals()).toEqual([TEAPOT_PROPOSAL])
  })

  it('keeps the Proposal and says the decision failed', async () => {
    await answerLoad([KETTLE_PROPOSAL])

    const rejecting = page.rejectProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/reject`),
      null,
      500
    )

    expect(await rejecting).toBe(false)
    expect(page.decisionRefusal()).toBe('failed')
    expect(page.proposals()).toEqual([KETTLE_PROPOSAL])
  })

  it('clears the last refusal when a decision is saved', async () => {
    await answerLoad([KETTLE_PROPOSAL, TEAPOT_PROPOSAL])
    const failing = page.rejectProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/reject`),
      null,
      500
    )
    await failing

    const approving = page.approveProposal({proposalId: TEAPOT_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${TEAPOT_PROPOSAL.id}/approve`),
      {...TEAPOT_PROPOSAL, state: 'approved'}
    )
    await approving

    expect(page.decisionRefusal()).toBeNull()
  })

  it('keeps only the newest load when loads answer out of order', async () => {
    const first = http.expectOne(OPEN_PROPOSALS_URL)
    const approving = page.approveProposal({proposalId: KETTLE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${KETTLE_PROPOSAL.id}/approve`),
      STALE_REFUSAL,
      409
    )
    await settle()
    flushResponse(http.expectOne(OPEN_PROPOSALS_URL), [TEAPOT_PROPOSAL])
    await approving
    flushResponse(first, [KETTLE_PROPOSAL, TEAPOT_PROPOSAL])
    await settle()

    expect(page.proposals()).toEqual([TEAPOT_PROPOSAL])
  })
})
