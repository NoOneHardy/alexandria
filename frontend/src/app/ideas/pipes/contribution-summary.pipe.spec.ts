import type {Contribution} from '@alexandria/common/contribution-schema'
import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'
import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {ContributionSummaryPipe} from './contribution-summary.pipe'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const KETTLE_NOTE = 'A friend said their kettle sings when the water is ready'
const KETTLE_QUESTION = 'Who shares a kettle?'
const KETTLE_ASSUMPTION = 'People tell the kettle how they take tea'
const KETTLE_REFUTING_NOTE = 'Nobody wanted to tell a kettle anything'
const KETTLE_PROBLEM = 'Tea is never made the way I like it'
const KETTLE_FIRST_STEP = 'Ask five tea drinkers how they take their tea'
const KETTLE_REPOSITORY_LINK = 'https://github.com/example/kettle'
const KETTLE_HAND_OFF_BRIEF = '# Kettle\n\nBuild the temperature control first.'
const REWRITTEN_KETTLE_HAND_OFF_BRIEF = '# Kettle\n\nStart with a hot plate.'

const KETTLE_PROPOSAL: DecidedCoreStatementProposal = {
  kind: 'core-statement-rewrite',
  id: 'proposal-1',
  coreStatement: 'A kettle that learns how you take tea',
  reason: 'Learning is more than remembering',
  agentName: 'Claude'
}

const TEA_SET_PROPOSAL: DecidedMergeProposal = {
  kind: 'merge',
  id: 'proposal-2',
  originalTitles: ['Tea-minded kettle', 'Self-warming teapot'],
  title: 'Tea set',
  coreStatement: 'Tea things that remember how you take tea',
  ideaType: 'business',
  reason: 'Both keep tea the way each person takes it',
  agentName: 'Claude',
  approvedTitle: null,
  approvedCoreStatement: null
}

const CASES: {contribution: Contribution; summary: string}[] = [
  {
    contribution: buildContribution({kind: 'note', body: KETTLE_NOTE}),
    summary: KETTLE_NOTE
  },
  {
    contribution: buildContribution({kind: 'captured', body: KETTLE_STATEMENT}),
    summary: `Captured the Idea: ${KETTLE_STATEMENT}`
  },
  {
    contribution: buildContribution({
      kind: 'title-changed',
      body: 'Remembering kettle',
      previousBody: 'Tea-minded kettle'
    }),
    summary: 'Renamed from "Tea-minded kettle" to "Remembering kettle"'
  },
  {
    contribution: buildContribution({
      kind: 'core-statement-rewritten',
      body: 'A kettle that brews tea the way each person likes it',
      previousBody: 'A kettle that remembers how each person takes tea'
    }),
    summary:
      'Rewrote the Core Statement from "A kettle that remembers how each person takes tea" to "A kettle that brews tea the way each person likes it"'
  },
  {
    contribution: buildContribution({
      kind: 'core-statement-proposal-approved',
      body: KETTLE_PROPOSAL.coreStatement,
      previousBody: KETTLE_STATEMENT,
      decidedProposal: KETTLE_PROPOSAL
    }),
    summary:
      'Approved the Proposal by Claude to rewrite the Core Statement from "A kettle that remembers how each person takes tea" to "A kettle that learns how you take tea"'
  },
  {
    contribution: buildContribution({
      kind: 'core-statement-proposal-approved',
      body: 'A kettle that learns each person’s tea',
      previousBody: KETTLE_STATEMENT,
      decidedProposal: KETTLE_PROPOSAL
    }),
    summary:
      'Approved the Proposal by Claude to rewrite the Core Statement from "A kettle that remembers how each person takes tea" to "A kettle that learns how you take tea", edited to "A kettle that learns each person’s tea"'
  },
  {
    contribution: buildContribution({
      kind: 'core-statement-proposal-rejected',
      body: KETTLE_PROPOSAL.coreStatement,
      decidedProposal: KETTLE_PROPOSAL
    }),
    summary:
      'Rejected the Proposal by Claude to rewrite the Core Statement to "A kettle that learns how you take tea"'
  },
  {
    contribution: buildContribution({
      kind: 'core-statement-proposal-rejected',
      body: KETTLE_PROPOSAL.coreStatement,
      note: 'Remembering is the point of it',
      decidedProposal: KETTLE_PROPOSAL
    }),
    summary:
      'Rejected the Proposal by Claude to rewrite the Core Statement to "A kettle that learns how you take tea", because: Remembering is the point of it'
  },
  {
    contribution: buildContribution({
      kind: 'merge-proposal-approved',
      body: 'Tea set',
      decidedProposal: {
        ...TEA_SET_PROPOSAL,
        approvedTitle: TEA_SET_PROPOSAL.title,
        approvedCoreStatement: TEA_SET_PROPOSAL.coreStatement
      }
    }),
    summary:
      'Approved the Proposal by Claude to merge "Tea-minded kettle" and "Self-warming teapot" into "Tea set"'
  },
  {
    contribution: buildContribution({
      kind: 'merge-proposal-approved',
      body: 'Warm tea set',
      decidedProposal: {
        ...TEA_SET_PROPOSAL,
        approvedTitle: 'Warm tea set',
        approvedCoreStatement: 'Tea things that stay warm'
      }
    }),
    summary:
      'Approved the Proposal by Claude to merge "Tea-minded kettle" and "Self-warming teapot" into "Tea set", with the Title edited to "Warm tea set" and the Core Statement edited from "Tea things that remember how you take tea" to "Tea things that stay warm"'
  },
  {
    contribution: buildContribution({
      kind: 'merge-proposal-rejected',
      body: 'Tea set',
      decidedProposal: {
        ...TEA_SET_PROPOSAL,
        originalTitles: [...TEA_SET_PROPOSAL.originalTitles, 'Tea cosy']
      }
    }),
    summary:
      'Rejected the Proposal by Claude to merge "Tea-minded kettle", "Self-warming teapot", and "Tea cosy" into "Tea set"'
  },
  {
    contribution: buildContribution({
      kind: 'merge-proposal-rejected',
      body: 'Tea set',
      note: 'One boils water, the other keeps tea',
      decidedProposal: TEA_SET_PROPOSAL
    }),
    summary:
      'Rejected the Proposal by Claude to merge "Tea-minded kettle" and "Self-warming teapot" into "Tea set", because: One boils water, the other keeps tea'
  },
  {
    contribution: buildContribution({
      kind: 'type-changed',
      body: 'physical-product',
      previousBody: 'software'
    }),
    summary: 'Changed the Idea Type from Software to Physical Product'
  },
  {
    contribution: buildContribution({
      kind: 'question-added',
      body: KETTLE_QUESTION
    }),
    summary: `Asked a Question: ${KETTLE_QUESTION}`
  },
  {
    contribution: buildContribution({
      kind: 'question-edited',
      body: KETTLE_QUESTION
    }),
    summary: `Reworded a Question: ${KETTLE_QUESTION}`
  },
  {
    contribution: buildContribution({
      kind: 'question-answered',
      body: 'Everyone at home'
    }),
    summary: 'Answered a Question: Everyone at home'
  },
  {
    contribution: buildContribution({
      kind: 'question-reopened',
      body: 'Everyone at home'
    }),
    summary: 'Reopened a Question, setting aside the answer: Everyone at home'
  },
  {
    contribution: buildContribution({
      kind: 'blocking-changed',
      body: 'blocking'
    }),
    summary: 'Marked a Question Blocking'
  },
  {
    contribution: buildContribution({
      kind: 'blocking-changed',
      body: 'not-blocking'
    }),
    summary: 'Marked a Question not Blocking'
  },
  {
    contribution: buildContribution({
      kind: 'assumption-added',
      body: KETTLE_ASSUMPTION
    }),
    summary: `Added an Assumption: ${KETTLE_ASSUMPTION}`
  },
  {
    contribution: buildContribution({
      kind: 'assumption-edited',
      body: KETTLE_ASSUMPTION
    }),
    summary: `Reworded an Assumption: ${KETTLE_ASSUMPTION}`
  },
  {
    contribution: buildContribution({
      kind: 'assumption-state-changed',
      body: 'refuted',
      note: KETTLE_REFUTING_NOTE
    }),
    summary: `Marked an Assumption Refuted, noting: ${KETTLE_REFUTING_NOTE}`
  },
  {
    contribution: buildContribution({
      kind: 'assumption-state-changed',
      body: 'confirmed'
    }),
    summary: 'Marked an Assumption Confirmed'
  },
  {
    contribution: buildContribution({
      kind: 'assumption-note-changed',
      body: 'refuted',
      note: KETTLE_REFUTING_NOTE
    }),
    summary: `Changed the note of an Assumption: ${KETTLE_REFUTING_NOTE}`
  },
  {
    contribution: buildContribution({
      kind: 'assumption-note-changed',
      body: 'refuted'
    }),
    summary: 'Removed the note of an Assumption'
  },
  {
    contribution: buildContribution({
      kind: 'problem-linked',
      body: KETTLE_PROBLEM
    }),
    summary: `Linked the Problem: ${KETTLE_PROBLEM}`
  },
  {
    contribution: buildContribution({
      kind: 'problem-unlinked',
      body: KETTLE_PROBLEM
    }),
    summary: `Unlinked the Problem: ${KETTLE_PROBLEM}`
  },
  {
    contribution: buildContribution({
      kind: 'link-added',
      body: 'Self-warming teapot',
      linkRelationship: 'built-on-by'
    }),
    summary: 'Added a Link: Built On By "Self-warming teapot"'
  },
  {
    contribution: buildContribution({
      kind: 'link-removed',
      body: 'Self-warming teapot',
      linkRelationship: 'conflicts-with'
    }),
    summary: 'Removed a Link: Conflicts With "Self-warming teapot"'
  },
  {
    contribution: buildContribution({
      kind: 'link-removed',
      body: 'Self-warming teapot',
      linkRelationship: 'merged-from'
    }),
    summary: 'Deleted the merged original “Self-warming teapot”'
  },
  {
    contribution: buildContribution({
      kind: 'merged',
      body: 'Self-warming teapot',
      linkRelationship: 'merged-into'
    }),
    summary: 'Merged Into “Self-warming teapot” in a Merge'
  },
  {
    contribution: buildContribution({
      kind: 'merged',
      body: 'Self-warming teapot',
      linkRelationship: 'merged-from'
    }),
    summary: 'Merged From “Self-warming teapot” in a Merge'
  },
  {
    contribution: buildContribution({kind: 'stage-changed', body: 'explored'}),
    summary: 'Moved the Idea to Explored'
  },
  {
    contribution: buildContribution({kind: 'stage-changed', body: 'shelved'}),
    summary: 'Shelved the Idea'
  },
  {
    contribution: buildContribution({kind: 'scale-set', body: 'large'}),
    summary: 'Set the Scale to Large'
  },
  {
    contribution: buildContribution({
      kind: 'first-step-set',
      body: KETTLE_FIRST_STEP
    }),
    summary: `Set the First Step: ${KETTLE_FIRST_STEP}`
  },
  {
    contribution: buildContribution({
      kind: 'first-step-cleared',
      body: KETTLE_FIRST_STEP
    }),
    summary: `Cleared the First Step: ${KETTLE_FIRST_STEP}`
  },
  {
    contribution: buildContribution({
      kind: 'graduated',
      body: KETTLE_REPOSITORY_LINK
    }),
    summary: `Graduated the Idea; the work continues at ${KETTLE_REPOSITORY_LINK}`
  },
  {
    contribution: buildContribution({
      kind: 'hand-off-brief-attached',
      body: KETTLE_HAND_OFF_BRIEF
    }),
    summary: 'Attached a Hand-off Brief'
  },
  {
    contribution: buildContribution({
      kind: 'hand-off-brief-attached',
      body: REWRITTEN_KETTLE_HAND_OFF_BRIEF,
      previousBody: KETTLE_HAND_OFF_BRIEF
    }),
    summary: 'Replaced the Hand-off Brief'
  },
  {
    contribution: buildContribution({
      kind: 'building-set-changed',
      body: 'attached'
    }),
    summary: 'Handed in a Custom Building Set'
  },
  {
    contribution: buildContribution({
      kind: 'building-set-changed',
      body: 'replaced'
    }),
    summary: 'Replaced the Custom Building Set'
  },
  {
    contribution: buildContribution({
      kind: 'building-set-changed',
      body: 'removed'
    }),
    summary: 'Removed the Custom Building Set'
  }
]

describe('ContributionSummaryPipe', () => {
  const pipe = new ContributionSummaryPipe()

  it.each(CASES)(
    'summarises a $contribution.kind Contribution as "$summary"',
    ({contribution, summary}) => {
      expect(pipe.transform(contribution)).toBe(summary)
    }
  )
})
