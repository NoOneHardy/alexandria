import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {buildIdea} from '../../testing/build-idea'
import {buildProposal} from '../../testing/build-proposal'
import {IdeaDetailComponent} from './idea-detail.component'

const KETTLE = buildIdea({id: 'idea-1'})
const PROPOSAL = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})

interface IdeaDetail {
  idea: Signal<Idea | null>
  proposals: Signal<Proposal[]>
  changedElsewhere: Signal<boolean>
  loadFailed: Signal<boolean>
  refreshFailed: Signal<boolean>
  coreStatementForm: FieldTree<{coreStatement: string}>
  approveProposal: (approval: ApproveProposal) => Promise<boolean>
  addNote: (text: string) => Promise<boolean>
  reload: () => Promise<void>
}

describe('IdeaDetailComponent', () => {
  let detail: IdeaDetail
  let http: HttpTestingController

  function answerLoad(idea: Idea, proposals: Proposal[]): void {
    flushResponse(http.expectOne(`/api/ideas/${idea.id}`), idea)
    flushResponse(http.expectOne('/api/problems'), [])
    flushResponse(http.expectOne(`/api/ideas/${idea.id}/proposals`), proposals)
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    const fixture = TestBed.createComponent(IdeaDetailComponent)
    fixture.componentRef.setInput('ideaId', KETTLE.id)
    detail = fixture.componentInstance as unknown as IdeaDetail
    http = TestBed.inject(HttpTestingController)
    TestBed.tick()
    answerLoad(KETTLE, [PROPOSAL])
    await settle()
  })

  it('reads the rewritten Idea and the Proposals left open after an approval', async () => {
    const rewritten = {
      ...KETTLE,
      coreStatement: PROPOSAL.coreStatement,
      version: 2
    }

    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      PROPOSAL
    )
    await settle()
    answerLoad(rewritten, [])

    expect(await approving).toBe(true)
    expect(detail.idea()).toEqual(rewritten)
    expect(detail.proposals()).toEqual([])
  })

  it('keeps showing the Idea, without the decided Proposal, when it cannot be read again after an approval', async () => {
    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      PROPOSAL
    )
    await settle()
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}`), null, 500)

    expect(await approving).toBe(true)
    expect(detail.refreshFailed()).toBe(true)
    expect(detail.loadFailed()).toBe(false)
    expect(detail.idea()).toEqual(KETTLE)
    expect(detail.proposals()).toEqual([])
  })

  it('keeps the Proposal and says the Idea changed when it can no longer be decided', async () => {
    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      {type: 'about:blank', title: 'Proposal stale', status: 409},
      409
    )

    expect(await approving).toBe(false)
    expect(detail.changedElsewhere()).toBe(true)
    expect(detail.proposals()).toEqual([PROPOSAL])
  })

  it('reads the Proposals again after a direct rewrite, which turns them stale', async () => {
    const rewritten = {...KETTLE, coreStatement: 'A kettle', version: 2}
    detail.coreStatementForm.coreStatement().value.set('A kettle')

    const submitting = submit(detail.coreStatementForm)
    flushResponse(
      http.expectOne(`/api/ideas/${KETTLE.id}/core-statement`),
      rewritten
    )
    await settle()
    answerLoad(rewritten, [])
    await submitting

    expect(detail.proposals()).toEqual([])
  })

  it('keeps a change saved while an older read of the Idea was on its way', async () => {
    const noted = {...KETTLE, version: 2}
    const reloading = detail.reload()
    const adding = detail.addNote('A friend’s kettle sings')
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}/notes`), noted)
    await adding

    answerLoad(KETTLE, [PROPOSAL])
    await reloading

    expect(detail.idea()).toEqual(noted)
  })

  it('keeps the newest Proposals when an older reload answers last', async () => {
    const olderReload = detail.reload()
    const olderIdea = http.expectOne(`/api/ideas/${KETTLE.id}`)
    const olderProblems = http.expectOne('/api/problems')
    const olderProposals = http.expectOne(`/api/ideas/${KETTLE.id}/proposals`)
    const newerReload = detail.reload()
    answerLoad(KETTLE, [])
    await newerReload

    flushResponse(olderIdea, KETTLE)
    flushResponse(olderProblems, [])
    flushResponse(olderProposals, [PROPOSAL])
    await olderReload

    expect(detail.proposals()).toEqual([])
  })
})
