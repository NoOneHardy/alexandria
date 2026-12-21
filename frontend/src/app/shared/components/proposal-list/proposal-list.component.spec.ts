import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildMergeProposal} from '../../testing/build-merge-proposal'
import {buildProposal} from '../../testing/build-proposal'
import type {SaveResult} from '../../models/save-result'
import {ProposalListComponent} from './proposal-list.component'

const PROPOSAL = buildProposal({id: 'proposal-1'})
const SECOND_PROPOSAL = buildProposal({id: 'proposal-2'})
const MERGE_PROPOSAL = buildMergeProposal({id: 'proposal-3'})
const SECOND_MERGE_PROPOSAL = buildMergeProposal({id: 'proposal-4'})
const REJECTION_REASON = 'Remembering is the point of it'

interface ProposalList {
  approving: Signal<boolean>
  editForm: FieldTree<{title: string; coreStatement: string}>
  rejectForm: FieldTree<{rejectionReason: string}>
  approve: (proposal: Proposal) => Promise<void>
  showEditForm: (proposal: Proposal) => void
  showRejectForm: (proposal: Proposal) => void
  cancel: () => void
  findShownForm: (proposal: Proposal) => 'edit' | 'reject' | null
}

describe('ProposalListComponent', () => {
  let list: ProposalList
  let fixture: ComponentFixture<ProposalListComponent>
  let approvals: ApproveProposal[]
  let rejections: RejectProposal[]
  let answerApproval: (result: SaveResult) => void
  let answerRejection: (rejected: boolean) => void
  let leftCount: number

  beforeEach(() => {
    approvals = []
    rejections = []
    leftCount = 0
    TestBed.configureTestingModule({providers: [provideRouter([])]})
    fixture = TestBed.createComponent(ProposalListComponent)
    fixture.componentRef.setInput('proposals', [
      PROPOSAL,
      SECOND_PROPOSAL,
      MERGE_PROPOSAL,
      SECOND_MERGE_PROPOSAL
    ])
    fixture.componentRef.setInput('labelledBy', 'proposals-heading')
    fixture.componentRef.setInput('emptyMessage', 'No Proposal is open.')
    fixture.componentRef.setInput(
      'approveProposal',
      (approval: ApproveProposal) => {
        approvals.push(approval)
        return new Promise<SaveResult>((resolve) => {
          answerApproval = resolve
        })
      }
    )
    fixture.componentRef.setInput(
      'rejectProposal',
      (rejection: RejectProposal) => {
        rejections.push(rejection)
        return new Promise<boolean>((resolve) => {
          answerRejection = resolve
        })
      }
    )
    fixture.componentInstance.decidedProposalLeft.subscribe(() => {
      leftCount++
    })
    list = fixture.componentInstance as unknown as ProposalList
    TestBed.tick()
  })

  afterEach(() => {
    vi.restoreAllMocks()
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
      answerRejection(true)
      await submitting

      expect(rejections).toEqual([rejection])
      expect(list.findShownForm(PROPOSAL)).toBeNull()
      expect(leftCount).toBe(1)
    }
  )

  it('keeps the form open when the rejection was not saved', async () => {
    list.showRejectForm(PROPOSAL)

    const submitting = submit(list.rejectForm)
    answerRejection(false)
    await submitting

    expect(list.findShownForm(PROPOSAL)).toBe('reject')
    expect(leftCount).toBe(0)
  })

  it('keeps the form of another Proposal opened before the decision was saved', async () => {
    list.showRejectForm(PROPOSAL)
    const submitting = submit(list.rejectForm)
    list.cancel()
    list.showEditForm(SECOND_PROPOSAL)

    answerRejection(true)
    await submitting

    expect(list.findShownForm(SECOND_PROPOSAL)).toBe('edit')
    expect(leftCount).toBe(0)
  })

  it('takes one approval at a time', async () => {
    const approving = list.approve(PROPOSAL)
    expect(list.approving()).toBe(true)

    answerApproval('saved')
    await approving

    expect(list.approving()).toBe(false)
    expect(leftCount).toBe(1)
  })

  it('starts the edit of a Merge from what was proposed and sends both texts trimmed', async () => {
    list.showEditForm(MERGE_PROPOSAL)
    expect(list.editForm().value()).toEqual({
      title: MERGE_PROPOSAL.title,
      coreStatement: MERGE_PROPOSAL.coreStatement
    })
    list.editForm.title().value.set(' Warm tea set ')

    const submitting = submit(list.editForm)
    answerApproval('saved')
    await submitting

    expect(approvals).toEqual([
      {
        proposalId: MERGE_PROPOSAL.id,
        title: 'Warm tea set',
        coreStatement: MERGE_PROPOSAL.coreStatement
      }
    ])
    expect(list.findShownForm(MERGE_PROPOSAL)).toBeNull()
    expect(leftCount).toBe(1)
  })

  it('sends no Merge without a Title', async () => {
    list.showEditForm(MERGE_PROPOSAL)
    list.editForm.title().value.set('  ')

    await submit(list.editForm)

    expect(approvals).toEqual([])
    expect(list.editForm.title().errors()).toHaveLength(1)
  })

  it('sends no Title with an edited Core Statement rewrite, which has none', async () => {
    list.showEditForm(PROPOSAL)

    const submitting = submit(list.editForm)
    answerApproval('saved')
    await submitting

    expect(approvals).toEqual([
      {proposalId: PROPOSAL.id, coreStatement: PROPOSAL.coreStatement}
    ])
  })

  it('shows a taken Title on the Title field and keeps what was typed', async () => {
    list.showEditForm(MERGE_PROPOSAL)
    list.editForm.title().value.set('Warm tea set')

    const submitting = submit(list.editForm)
    answerApproval('title-taken')
    await submitting

    expect(list.findShownForm(MERGE_PROPOSAL)).toBe('edit')
    expect(list.editForm.title().value()).toBe('Warm tea set')
    expect(list.editForm.title().errors()).toMatchObject([{kind: 'taken'}])
    expect(leftCount).toBe(0)
  })

  it('opens the edit form with the refusal when the Title of a Merge approved as it is was taken', async () => {
    const approving = list.approve(MERGE_PROPOSAL)
    answerApproval('title-taken')
    await approving

    expect(list.findShownForm(MERGE_PROPOSAL)).toBe('edit')
    expect(list.editForm.title().value()).toBe(MERGE_PROPOSAL.title)
    expect(list.editForm.title().touched()).toBe(true)
    expect(list.editForm.title().errors()).toMatchObject([{kind: 'taken'}])
    expect(approvals).toHaveLength(1)
    expect(leftCount).toBe(0)
  })

  it('keeps a form opened before the approval was refused for a taken Title', async () => {
    const approving = list.approve(MERGE_PROPOSAL)
    list.showRejectForm(PROPOSAL)
    list.rejectForm.rejectionReason().value.set(REJECTION_REASON)

    answerApproval('title-taken')
    await approving

    expect(list.findShownForm(PROPOSAL)).toBe('reject')
    expect(list.rejectForm.rejectionReason().value()).toBe(REJECTION_REASON)
  })

  it('leaves the Title of another Merge alone when the one sent before was taken', async () => {
    list.showEditForm(MERGE_PROPOSAL)
    const submitting = submit(list.editForm)
    list.cancel()
    list.showEditForm(SECOND_MERGE_PROPOSAL)

    answerApproval('title-taken')
    await submitting

    expect(list.findShownForm(SECOND_MERGE_PROPOSAL)).toBe('edit')
    expect(list.editForm.title().errors()).toEqual([])
  })

  it('says nothing when it was destroyed before the approval was saved', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const approving = list.approve(MERGE_PROPOSAL)

    fixture.destroy()
    answerApproval('saved')

    await approving
    expect(leftCount).toBe(0)
    // Angular only warns about an output that emits after the destruction.
    expect(warn).not.toHaveBeenCalled()
  })
})
