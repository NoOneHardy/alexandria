import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProposal} from '../../testing/build-proposal'
import {IdeaProposalsComponent} from './idea-proposals.component'

const PROPOSAL = buildProposal({id: 'proposal-1'})
const SECOND_PROPOSAL = buildProposal({id: 'proposal-2'})
const REJECTION_REASON = 'Remembering is the point of it'

interface IdeaProposals {
  approving: Signal<boolean>
  rejectForm: FieldTree<{rejectionReason: string}>
  approve: (proposal: Proposal) => Promise<void>
  showEditForm: (proposal: Proposal) => void
  showRejectForm: (proposal: Proposal) => void
  cancel: () => void
  findShownForm: (proposal: Proposal) => 'edit' | 'reject' | null
}

describe('IdeaProposalsComponent', () => {
  let panel: IdeaProposals
  let rejections: RejectProposal[]
  let answerDecision: (decided: boolean) => void

  beforeEach(() => {
    rejections = []
    const fixture = TestBed.createComponent(IdeaProposalsComponent)
    const decide = () =>
      new Promise<boolean>((resolve) => {
        answerDecision = resolve
      })
    fixture.componentRef.setInput('proposals', [PROPOSAL, SECOND_PROPOSAL])
    fixture.componentRef.setInput('approveProposal', decide)
    fixture.componentRef.setInput(
      'rejectProposal',
      (rejection: RejectProposal) => {
        rejections.push(rejection)
        return decide()
      }
    )
    panel = fixture.componentInstance as unknown as IdeaProposals
    TestBed.tick()
  })

  it.each([
    ['without a reason', '   ', {proposalId: PROPOSAL.id}],
    [
      'with the trimmed reason',
      ` ${REJECTION_REASON} `,
      {proposalId: PROPOSAL.id, rejectionReason: REJECTION_REASON}
    ]
  ])('rejects %s and closes the form', async (_, typed, rejection) => {
    panel.showRejectForm(PROPOSAL)
    panel.rejectForm.rejectionReason().value.set(typed)

    const submitting = submit(panel.rejectForm)
    answerDecision(true)
    await submitting

    expect(rejections).toEqual([rejection])
    expect(panel.findShownForm(PROPOSAL)).toBeNull()
  })

  it('keeps the form open when the rejection was not saved', async () => {
    panel.showRejectForm(PROPOSAL)

    const submitting = submit(panel.rejectForm)
    answerDecision(false)
    await submitting

    expect(panel.findShownForm(PROPOSAL)).toBe('reject')
  })

  it('keeps the form of another Proposal opened before the decision was saved', async () => {
    panel.showRejectForm(PROPOSAL)
    const submitting = submit(panel.rejectForm)
    panel.cancel()
    panel.showEditForm(SECOND_PROPOSAL)

    answerDecision(true)
    await submitting

    expect(panel.findShownForm(SECOND_PROPOSAL)).toBe('edit')
  })

  it('takes one approval at a time', async () => {
    const approving = panel.approve(PROPOSAL)
    expect(panel.approving()).toBe(true)

    answerDecision(true)
    await approving

    expect(panel.approving()).toBe(false)
  })
})
