import type {Page} from '@playwright/test'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'
import {KETTLE_PROPOSED_STATEMENT} from './kettle-proposed-statement.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'

const UNDECIDED = {
  state: 'open',
  accountId: 'account-1',
  accountName: 'Robin Keller',
  agentClientId: 'research-agent',
  agentName: 'Research Agent',
  createdAt: '2026-12-01T12:00:00.000Z',
  approvedCoreStatement: null,
  rejectionReason: null,
  decidingAccountId: null,
  decidingAccountName: null,
  decidedAt: null
} as const

/**
 * Lets an Idea's page show the Idea with everything loose that can be: a new
 * Core Statement, Questions, Assumptions and a Merge that turns stale.
 */
export async function serveLooseEnds(
  page: Page,
  {merges = 1}: {merges?: number} = {}
): Promise<void> {
  await page.route('**/api/ideas/*', async (route) => {
    const response = await route.fetch()
    const idea = (await response.json()) as Idea
    await route.fulfill({
      response,
      json: {
        ...idea,
        questions: [
          'What happens to kettles nobody can repair?',
          'Does the kettle need insurance?'
        ].map((text) => ({id: text, text, blocking: false, answer: null})),
        assumptions: [
          {text: 'Three people know how to solder.', state: 'refuted'},
          {text: 'People stay for a second cup.', state: 'untested'}
        ].map((assumption) => ({
          ...assumption,
          id: assumption.text,
          note: null
        }))
      }
    })
  })
  await page.route('**/api/ideas/*/proposals', async (route) => {
    const [, ideaId = ''] = /ideas\/([^/]+)\//.exec(route.request().url()) ?? []
    const title = 'Tea-minded kettle'
    const rewrite: CoreStatementProposal = {
      ...UNDECIDED,
      id: 'rewrite',
      kind: 'core-statement-rewrite',
      ideaId,
      ideaTitle: title,
      coreStatement: KETTLE_PROPOSED_STATEMENT,
      reason: KETTLE_PROPOSAL_REASON
    }
    const merge: MergeProposal = {
      ...UNDECIDED,
      id: 'merge',
      kind: 'merge',
      originals: [
        {id: ideaId, title},
        {id: 'teapot', title: 'Self-warming teapot'}
      ],
      title: 'Tea set that knows you',
      coreStatement: 'Tea things that remember how you take tea',
      ideaType: 'business',
      reason: MERGE_PROPOSAL_REASON,
      approvedTitle: null
    }
    await route.fulfill({
      json: [
        rewrite,
        ...Array.from({length: merges}, (_, index) => ({
          ...merge,
          id: `merge-${String(index)}`
        }))
      ]
    })
  })
}
