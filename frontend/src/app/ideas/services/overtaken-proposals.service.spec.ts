import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildProposal} from '../../shared/testing/build-proposal'
import {IdeaFormsService} from './idea-forms.service'
import {OvertakenProposalsService} from './overtaken-proposals.service'

const KETTLE = buildIdea({id: 'kettle'})
const PROPOSAL = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})
const TYPED_STATEMENT = 'A kettle that listens'
const TYPED_REASON = 'Listening is not the point'

describe('OvertakenProposalsService', () => {
  let overtaken: OvertakenProposalsService
  let forms: IdeaFormsService
  let drafts: DraftService

  beforeEach(() => {
    sessionStorage.clear()
    TestBed.configureTestingModule({
      providers: [IdeaFormsService, OvertakenProposalsService]
    })
    overtaken = TestBed.inject(OvertakenProposalsService)
    forms = TestBed.inject(IdeaFormsService)
    drafts = TestBed.inject(DraftService)
    forms.startOverFor(KETTLE.id)
  })

  it('shows nothing for a Proposal that left without anyone being at it', () => {
    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals()).toEqual([])
  })

  it('shows a Proposal whose decision was refused, although nothing was written', () => {
    overtaken.addRefused(PROPOSAL.id)
    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals()).toEqual([
      {
        proposalId: PROPOSAL.id,
        explanation:
          'The Core Statement changed meanwhile, so this Proposal can no longer be decided.',
        written: null
      }
    ])
  })

  it('shows what was written for a Proposal that is no longer open, also after a reload of the page', () => {
    drafts.keep(forms.buildProposalKey(PROPOSAL.id, 'edit'), TYPED_STATEMENT)
    drafts.keep(forms.buildProposalKey(PROPOSAL.id, 'reject'), TYPED_REASON)

    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals().map(({written}) => written)).toEqual(
      expect.arrayContaining([
        {
          form: 'edit',
          formKey: 'kettle:proposal:proposal-1:edit',
          text: TYPED_STATEMENT
        },
        {
          form: 'reject',
          formKey: 'kettle:proposal:proposal-1:reject',
          text: TYPED_REASON
        }
      ])
    )
    expect(overtaken.proposals()).toHaveLength(2)
  })

  it('leaves the text written for an open Proposal to its form', () => {
    drafts.keep(forms.buildProposalKey(PROPOSAL.id, 'edit'), TYPED_STATEMENT)

    overtaken.showOvertaken(KETTLE, [PROPOSAL])

    expect(overtaken.proposals()).toEqual([])
  })

  it('shows neither blank text nor text written for another Idea', () => {
    drafts.keep(forms.buildProposalKey(PROPOSAL.id, 'reject'), '  ')
    drafts.keep('teapot:proposal:proposal-2:edit', TYPED_STATEMENT)

    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals()).toEqual([])
  })

  it.each([
    {
      kind: 'core-statement-proposal-approved' as const,
      explanation:
        'Grace Hopper approved this Proposal meanwhile, so it can no longer be decided.'
    },
    {
      kind: 'core-statement-proposal-rejected' as const,
      explanation:
        'Grace Hopper rejected this Proposal meanwhile, so it can no longer be decided.'
    }
  ])('says who decided it elsewhere: $kind', ({kind, explanation}) => {
    const {id, coreStatement, reason, agentName} = PROPOSAL
    const decided = buildContribution({
      kind,
      body: coreStatement,
      accountName: 'Grace Hopper',
      decidedProposal: {
        kind: 'core-statement-rewrite',
        id,
        coreStatement,
        reason,
        agentName
      }
    })
    overtaken.addRefused(id)

    overtaken.showOvertaken({...KETTLE, contributions: [decided]}, [])

    expect(overtaken.proposals()[0]?.explanation).toBe(explanation)
  })

  it('forgets one that is closed, with what was written, and keeps the others', () => {
    drafts.keep(forms.buildProposalKey(PROPOSAL.id, 'edit'), TYPED_STATEMENT)
    overtaken.addRefused('proposal-2')
    overtaken.showOvertaken(KETTLE, [])
    const written = overtaken.proposals().find((one) => one.written !== null)
    if (written === undefined) throw new Error('No written text is shown')

    overtaken.close(written)
    expect(overtaken.proposals()).toHaveLength(1)
    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals().map(({proposalId}) => proposalId)).toEqual([
      'proposal-2'
    ])
  })

  it('says that the Idea was merged meanwhile', () => {
    overtaken.addRefused(PROPOSAL.id)

    overtaken.showOvertaken({...KETTLE, mergedIntoTitle: 'Tea set'}, [])

    expect(overtaken.proposals()[0]?.explanation).toBe(
      'This Idea was merged meanwhile, so this Proposal can no longer be decided.'
    )
  })

  it('shows a refused one, but no other, while the open Proposals are unknown', () => {
    drafts.keep(forms.buildProposalKey('proposal-2', 'edit'), TYPED_STATEMENT)
    overtaken.addRefused(PROPOSAL.id)

    overtaken.showOvertaken(KETTLE, null)

    expect(overtaken.proposals().map(({proposalId}) => proposalId)).toEqual([
      PROPOSAL.id
    ])
  })

  it('forgets one without a text for good once it is closed', () => {
    overtaken.addRefused(PROPOSAL.id)
    overtaken.showOvertaken(KETTLE, [])
    const [refused] = overtaken.proposals()
    if (refused === undefined) throw new Error('No Proposal is shown')

    overtaken.close(refused)
    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals()).toEqual([])
  })

  it('takes nothing along to the next Idea', () => {
    overtaken.addRefused(PROPOSAL.id)
    overtaken.showOvertaken(KETTLE, [])

    overtaken.startOver()
    expect(overtaken.proposals()).toEqual([])
    overtaken.showOvertaken(KETTLE, [])

    expect(overtaken.proposals()).toEqual([])
  })
})
