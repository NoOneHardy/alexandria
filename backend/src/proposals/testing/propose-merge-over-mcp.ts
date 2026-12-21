import {
  type MergeProposal,
  mergeProposalSchema
} from '@alexandria/common/merge-proposal-schema'
import type {ProposeMerge} from '@alexandria/common/propose-merge-schema'
import type {Client} from '@modelcontextprotocol/client'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {uniqueTitle} from '../../ideas/testing/unique-title.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'

export async function proposeMergeOverMcp(
  mcp: Client,
  originals: {id: string}[],
  proposed: Partial<ProposeMerge> = {}
): Promise<MergeProposal> {
  return mergeProposalSchema.parse(
    (
      await mcp.callTool({
        name: 'propose_merge',
        arguments: {
          ideaIds: originals.map(({id}) => id),
          title: uniqueTitle(),
          coreStatement: KETTLE_STATEMENT,
          ideaType: 'software',
          reason: MERGE_PROPOSAL_REASON,
          ...proposed
        }
      })
    ).structuredContent
  )
}
