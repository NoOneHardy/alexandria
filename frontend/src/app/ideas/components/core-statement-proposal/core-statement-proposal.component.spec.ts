import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import type {SaveResult} from '../../../shared/models/save-result'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {CoreStatementProposalComponent} from './core-statement-proposal.component'

const PROPOSAL = buildProposal({id: 'proposal-1'})

interface ProposalCard {
  shown: Signal<boolean>
  unfolded: WritableSignal<boolean>
  approving: Signal<boolean>
  approve: () => Promise<void>
  approveEdited: (coreStatement: string) => Promise<boolean>
  reject: (rejectionReason: string) => Promise<boolean>
}

describe('CoreStatementProposalComponent', () => {
  let fixture: ComponentFixture<CoreStatementProposalComponent>
  let card: ProposalCard
  let forms: IdeaFormsService
  let approvals: ApproveProposal[]
  let rejections: RejectProposal[]
  let answerApproval: (result: SaveResult) => void

  beforeEach(() => {
    approvals = []
    rejections = []
    TestBed.configureTestingModule({
      providers: [IdeaFormsService, provideRouter([])]
    })
    forms = TestBed.inject(IdeaFormsService)
    fixture = TestBed.createComponent(CoreStatementProposalComponent)
    card = fixture.componentInstance as unknown as ProposalCard
    const inputs = {
      proposal: PROPOSAL,
      coreStatement: 'A kettle',
      graduated: false,
      leads: true,
      approveProposal: (approval: ApproveProposal) => {
        approvals.push(approval)
        return new Promise<SaveResult>((resolve) => {
          answerApproval = resolve
        })
      },
      rejectProposal: (rejection: RejectProposal) => {
        rejections.push(rejection)
        return Promise.resolve(true)
      }
    }
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value)
    }
  })

  it('is shown in full unless the Idea is Graduated', () => {
    expect(card.shown()).toBe(true)

    fixture.componentRef.setInput('graduated', true)
    expect(card.shown()).toBe(false)

    card.unfolded.set(true)
    expect(card.shown()).toBe(true)
  })

  it.each(['edit', 'reject'] as const)(
    'is shown on a Graduated Idea while its %s form is open',
    (form) => {
      fixture.componentRef.setInput('graduated', true)

      forms.open(forms.buildProposalKey(PROPOSAL.id, form))

      expect(card.shown()).toBe(true)
    }
  )

  it('sends one approval at a time', async () => {
    const approving = card.approve()
    await card.approve()
    expect(card.approving()).toBe(true)

    answerApproval('not-saved')
    await approving

    expect(approvals).toEqual([{proposalId: PROPOSAL.id}])
    expect(card.approving()).toBe(false)
  })

  it.each([
    {result: 'saved' as const, saved: true},
    {result: 'not-saved' as const, saved: false}
  ])(
    'tells the edit form whether its version was saved: $result',
    async ({result, saved}) => {
      const approving = card.approveEdited('A kettle that listens')
      answerApproval(result)

      expect(await approving).toBe(saved)
      expect(approvals).toEqual([
        {proposalId: PROPOSAL.id, coreStatement: 'A kettle that listens'}
      ])
    }
  )

  it('sends a reason only when one was written', async () => {
    await card.reject('')
    await card.reject('Listening is not the point')

    expect(rejections).toEqual([
      {proposalId: PROPOSAL.id},
      {
        proposalId: PROPOSAL.id,
        rejectionReason: 'Listening is not the point'
      }
    ])
  })
})
