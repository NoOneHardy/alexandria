import type {Contribution} from '@alexandria/common/contribution-schema'
import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'
import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {ContributionDetailsPipe} from './contribution-details.pipe'

const PROPOSAL: DecidedCoreStatementProposal = {
  kind: 'core-statement-rewrite',
  id: 'proposal-1',
  coreStatement: 'A kettle that learns',
  reason: 'Learning is more than remembering',
  agentName: 'Claude'
}

const MERGE_PROPOSAL: DecidedMergeProposal = {
  kind: 'merge',
  id: 'proposal-2',
  originalTitles: ['Kettle', 'Teapot'],
  title: 'Tea set',
  coreStatement: 'Tea things that remember',
  ideaType: 'business',
  reason: 'Both keep tea warm',
  agentName: 'Claude',
  approvedTitle: null,
  approvedCoreStatement: null
}

type Change = Partial<Contribution> & Pick<Contribution, 'kind' | 'body'>

const CASES: {change: Change; details: string[]}[] = [
  {
    change: {
      kind: 'merge-proposal-approved',
      body: 'Tea set',
      decidedProposal: {
        ...MERGE_PROPOSAL,
        approvedTitle: MERGE_PROPOSAL.title,
        approvedCoreStatement: MERGE_PROPOSAL.coreStatement
      }
    },
    details: [
      'Approved the Proposal by Claude to merge "Kettle" and "Teapot" into "Tea set"'
    ]
  },
  {
    change: {
      kind: 'merged',
      body: 'Teapot',
      linkRelationship: 'merged-from'
    },
    details: []
  },
  {change: {kind: 'captured', body: 'A kettle'}, details: ['A kettle']},
  {
    change: {kind: 'title-changed', body: 'Tea kettle', previousBody: 'Kettle'},
    details: ['Before: Kettle', 'After: Tea kettle']
  },
  {
    change: {
      kind: 'core-statement-rewritten',
      body: 'A new one',
      previousBody: 'An old one'
    },
    details: ['Before: An old one', 'After: A new one']
  },
  {
    change: {
      kind: 'core-statement-proposal-approved',
      body: PROPOSAL.coreStatement,
      previousBody: 'An old one',
      decidedProposal: PROPOSAL
    },
    details: ['Before: An old one', 'After: A kettle that learns']
  },
  {
    change: {
      kind: 'core-statement-proposal-approved',
      body: 'A kettle that listens',
      previousBody: 'An old one',
      decidedProposal: PROPOSAL
    },
    details: ['Before: An old one', 'After: A kettle that listens']
  },
  {
    change: {
      kind: 'core-statement-proposal-rejected',
      body: PROPOSAL.coreStatement,
      decidedProposal: PROPOSAL
    },
    details: ['A kettle that learns']
  },
  {
    change: {
      kind: 'core-statement-proposal-rejected',
      body: PROPOSAL.coreStatement,
      note: 'It remembers',
      decidedProposal: PROPOSAL
    },
    details: ['A kettle that learns', 'Reason: It remembers']
  },
  {
    change: {
      kind: 'merge-proposal-rejected',
      body: 'Tea set',
      note: 'They differ',
      decidedProposal: MERGE_PROPOSAL
    },
    details: [
      'Rejected the Proposal by Claude to merge "Kettle" and "Teapot" into "Tea set", because: They differ'
    ]
  },
  {change: {kind: 'assumption-state-changed', body: 'confirmed'}, details: []},
  {
    change: {kind: 'graduated', body: 'https://example.org/kettle'},
    details: ['https://example.org/kettle']
  },
  {
    change: {kind: 'hand-off-brief-attached', body: '# Kettle'},
    details: ['# Kettle']
  },
  {
    change: {
      kind: 'hand-off-brief-attached',
      body: '# New',
      previousBody: '# Old'
    },
    details: ['Before: # Old', 'After: # New']
  },
  {change: {kind: 'stage-changed', body: 'shaped'}, details: []},
  {change: {kind: 'problem-linked', body: 'Cold tea'}, details: []},
  {
    change: {kind: 'type-changed', body: 'business', previousBody: 'software'},
    details: []
  }
]

describe('ContributionDetailsPipe', () => {
  const pipe = new ContributionDetailsPipe()

  it.each(CASES)('says of $change that $details', ({change, details}) => {
    const contribution = buildContribution(change)
    expect(pipe.transform(contribution, [contribution])).toEqual(details)
  })

  it('names the Question as it was when it was answered or reopened', () => {
    const about = {questionId: 'sharing'}
    const answered = buildContribution({
      kind: 'question-answered',
      body: 'Flatmates',
      ...about
    })
    const reopened = buildContribution({
      kind: 'question-reopened',
      body: 'Flatmates',
      ...about
    })
    const contributions = [
      buildContribution({
        kind: 'question-added',
        body: 'Who shares it?',
        ...about
      }),
      buildContribution({
        kind: 'question-added',
        body: 'Does it whistle?',
        questionId: 'whistling'
      }),
      answered,
      buildContribution({
        kind: 'question-edited',
        body: 'Who shares it at home?',
        ...about
      }),
      reopened
    ]

    expect(pipe.transform(answered, contributions)).toEqual([
      'Who shares it?',
      'Flatmates'
    ])
    expect(pipe.transform(reopened, contributions)).toEqual([
      'Who shares it at home?'
    ])
  })

  it('names the Assumption whose state or note changed', () => {
    const about = {assumptionId: 'telling'}
    const refuted = buildContribution({
      kind: 'assumption-state-changed',
      body: 'refuted',
      note: 'Nobody did',
      ...about
    })
    const confirmed = buildContribution({
      kind: 'assumption-state-changed',
      body: 'confirmed',
      ...about
    })
    const contributions = [
      buildContribution({
        kind: 'assumption-added',
        body: 'People tell the kettle',
        ...about
      }),
      refuted,
      confirmed
    ]

    expect(pipe.transform(refuted, contributions)).toEqual([
      'People tell the kettle',
      'Nobody did'
    ])
    expect(pipe.transform(confirmed, contributions)).toEqual([
      'People tell the kettle'
    ])
  })
})
