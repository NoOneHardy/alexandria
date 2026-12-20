import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProposal} from '../../testing/build-proposal'
import {ProposalListComponent} from './proposal-list.component'

const PROPOSAL = buildProposal({id: 'proposal-1'})
const SECOND_PROPOSAL = buildProposal({id: 'proposal-2'})
const REJECTION_REASON = 'Remembering is the point of it'

interface ProposalList {
  approving: Signal<boolean>
  rejectForm: FieldTree<{rejectionReason: string}>
  approve: (proposal: Proposal) => Promise<void>
  showEditForm: (proposal: Proposal) => void
  showRejectForm: (proposal: Proposal) => void
  cancel: () => void
  findShownForm: (proposal: Proposal) => 'edit' | 'reject' | null
}

describe('ProposalListComponent', () => {
  let list: ProposalList
  let rejections: RejectProposal[]
  let answerDecision: (decided: boolean) => void
  let leftCount: number

  beforeEach(() => {
    rejections = []
    leftCount = 0
    const fixture = TestBed.createComponent(ProposalListComponent)
    const decide = () =>
      new Promise<boolean>((resolve) => {
        answerDecision = resolve
      })
    fixture.componentRef.setInput('proposals', [PROPOSAL, SECOND_PROPOSAL])
    fixture.componentRef.setInput('labelledBy', 'proposals-heading')
    fixture.componentRef.setInput('emptyMessage', 'No Proposal is open.')
    fixture.componentRef.setInput('approveProposal', decide)
    fixture.componentRef.setInput(
      'rejectProposal',
      (rejection: RejectProposal) => {
        rejections.push(rejection)
        return decide()
      }
    )
    fixture.componentInstance.decidedProposalLeft.subscribe(() => {
      leftCount++
    })
    list = fixture.componentInstance as unknown as ProposalList
    TestBed.tick()
  })

  it.each([
    ['without a reason', '   ', {proposalId: PROPOSAL.id}],
    [
      'with the trimmed reason',
      ` ${REJECTION_REASON} `,
      {proposalId: PROPOSAL.id, rejectionReason: REJECTION_REASON}
    ]
  ])(
    'rejects %s, closes the form and lets the Proposal leave',
    async (_, typed, rejection) => {
      list.showRejectForm(PROPOSAL)
      list.rejectForm.rejectionReason().value.set(typed)

      const submitting = submit(list.rejectForm)
      answerDecision(true)
      await submitting

      expect(rejections).toEqual([rejection])
      expect(list.findShownForm(PROPOSAL)).toBeNull()
      expect(leftCount).toBe(1)
    }
  )

  it('keeps the form open when the rejection was not saved', async () => {
    list.showRejectForm(PROPOSAL)

    const submitting = submit(list.rejectForm)
    answerDecision(false)
    await submitting

    expect(list.findShownForm(PROPOSAL)).toBe('reject')
    expect(leftCount).toBe(0)
  })

  it('keeps the form of another Proposal opened before the decision was saved', async () => {
    list.showRejectForm(PROPOSAL)
    const submitting = submit(list.rejectForm)
    list.cancel()
    list.showEditForm(SECOND_PROPOSAL)

    answerDecision(true)
    await submitting

    expect(list.findShownForm(SECOND_PROPOSAL)).toBe('edit')
    expect(leftCount).toBe(0)
  })

  it('takes one approval at a time', async () => {
    const approving = list.approve(PROPOSAL)
    expect(list.approving()).toBe(true)

    answerDecision(true)
    await approving

    expect(list.approving()).toBe(false)
  })
})
