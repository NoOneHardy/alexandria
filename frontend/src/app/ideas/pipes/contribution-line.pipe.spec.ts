import {
  type ContributionKind,
  contributionKindSchema
} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'
import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {ContributionLinePipe} from './contribution-line.pipe'

const LONG_TEXT = 'A kettle that remembers how each person takes tea '.repeat(
  20
)

const PROPOSAL: DecidedCoreStatementProposal = {
  kind: 'core-statement-rewrite',
  id: 'proposal-1',
  coreStatement: LONG_TEXT,
  reason: LONG_TEXT,
  agentName: 'Claude'
}

const MERGE_PROPOSAL: DecidedMergeProposal = {
  kind: 'merge',
  id: 'proposal-2',
  originalTitles: ['Kettle', 'Teapot'],
  title: 'Tea set',
  coreStatement: LONG_TEXT,
  ideaType: 'business',
  reason: LONG_TEXT,
  agentName: 'Claude',
  approvedTitle: null,
  approvedCoreStatement: null
}

type Change = Partial<Contribution> & Pick<Contribution, 'body'>

const CHANGES: Record<
  Exclude<ContributionKind, 'note'>,
  {change: Change; line: string}
> = {
  captured: {change: {body: LONG_TEXT}, line: 'Captured the Idea'},
  merged: {
    change: {body: 'Teapot', linkRelationship: 'merged-from'},
    line: 'Merged From “Teapot” in a Merge'
  },
  'title-changed': {
    change: {body: 'Tea kettle', previousBody: 'Kettle'},
    line: 'Changed the Title'
  },
  'core-statement-rewritten': {
    change: {body: LONG_TEXT, previousBody: LONG_TEXT},
    line: 'Rewrote the Core Statement'
  },
  'core-statement-proposal-approved': {
    change: {
      body: LONG_TEXT,
      previousBody: LONG_TEXT,
      decidedProposal: PROPOSAL
    },
    line: 'Approved a Proposal by Claude'
  },
  'core-statement-proposal-rejected': {
    change: {body: LONG_TEXT, note: LONG_TEXT, decidedProposal: PROPOSAL},
    line: 'Rejected a Proposal by Claude'
  },
  'merge-proposal-approved': {
    change: {body: 'Tea set', decidedProposal: MERGE_PROPOSAL},
    line: 'Approved a Merge Proposal by Claude'
  },
  'merge-proposal-rejected': {
    change: {
      body: 'Tea set',
      note: LONG_TEXT,
      decidedProposal: MERGE_PROPOSAL
    },
    line: 'Rejected a Merge Proposal by Claude'
  },
  'type-changed': {
    change: {body: 'business', previousBody: 'software'},
    line: 'Changed the Idea Type to Business'
  },
  'question-added': {change: {body: LONG_TEXT}, line: 'Asked a Question'},
  'question-edited': {change: {body: LONG_TEXT}, line: 'Reworded a Question'},
  'question-answered': {
    change: {body: LONG_TEXT},
    line: 'Answered a Question'
  },
  'question-reopened': {
    change: {body: LONG_TEXT},
    line: 'Reopened a Question'
  },
  'blocking-changed': {
    change: {body: 'blocking'},
    line: 'Marked a Question Blocking'
  },
  'assumption-added': {
    change: {body: LONG_TEXT},
    line: 'Added an Assumption'
  },
  'assumption-edited': {
    change: {body: LONG_TEXT},
    line: 'Reworded an Assumption'
  },
  'assumption-state-changed': {
    change: {body: 'refuted', note: LONG_TEXT},
    line: 'Marked an Assumption Refuted'
  },
  'assumption-note-changed': {
    change: {body: LONG_TEXT, note: LONG_TEXT},
    line: 'Changed the note of an Assumption'
  },
  'problem-linked': {
    change: {body: 'Cold tea'},
    line: 'Linked the Problem “Cold tea”'
  },
  'problem-unlinked': {
    change: {body: 'Cold tea'},
    line: 'Unlinked the Problem “Cold tea”'
  },
  'link-added': {
    change: {body: 'Teapot', linkRelationship: 'builds-on'},
    line: 'Added a Link to “Teapot”'
  },
  'link-removed': {
    change: {body: 'Teapot', linkRelationship: 'builds-on'},
    line: 'Removed the Link to “Teapot”'
  },
  'stage-changed': {
    change: {body: 'shaped'},
    line: 'Moved to Shaped'
  },
  'scale-set': {change: {body: 'large'}, line: 'Set the Scale to Large'},
  'first-step-set': {change: {body: LONG_TEXT}, line: 'Set the First Step'},
  'first-step-cleared': {
    change: {body: LONG_TEXT},
    line: 'Cleared the First Step'
  },
  graduated: {
    change: {body: `https://example.org/${'kettle'.repeat(100)}`},
    line: 'Graduated the Idea'
  },
  'hand-off-brief-attached': {
    change: {body: LONG_TEXT},
    line: 'Attached a Hand-off Brief'
  },
  'building-set-changed': {
    change: {body: 'replaced'},
    line: 'Replaced the Custom Building Set'
  }
}

describe('ContributionLinePipe', () => {
  const pipe = new ContributionLinePipe()

  for (const kind of contributionKindSchema.exclude(['note']).options) {
    const {change, line} = CHANGES[kind]
    it(`says in one short line: ${line}`, () => {
      expect(pipe.transform(buildContribution({kind, ...change}))).toBe(line)
    })
  }

  it('says that the Idea was shelved', () => {
    expect(
      pipe.transform(
        buildContribution({kind: 'stage-changed', body: 'shelved'})
      )
    ).toBe('Shelved the Idea')
  })

  it('says that a merged original was deleted, which takes its Link along', () => {
    expect(
      pipe.transform(
        buildContribution({
          kind: 'link-removed',
          body: 'Teapot',
          linkRelationship: 'merged-from'
        })
      )
    ).toBe('Deleted the merged original “Teapot”')
  })

  it('says that the note of an Assumption was removed', () => {
    expect(
      pipe.transform(
        buildContribution({kind: 'assumption-note-changed', body: LONG_TEXT})
      )
    ).toBe('Removed the note of an Assumption')
  })
})
