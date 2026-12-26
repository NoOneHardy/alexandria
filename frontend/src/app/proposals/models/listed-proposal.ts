import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'

/** An open Proposal as the list shows it, with the way to its decision. */
export interface ListedProposal extends Pick<
  Proposal,
  'id' | 'agentName' | 'createdAt'
> {
  /** What it proposes. */
  title: string
  /** The Ideas to merge, or the new Core Statement. */
  detail: string
  address: readonly string[]
  /** Whether it is decided in the merge view, which leads back here. */
  isMerge: boolean
  /** The Ideas whose Buildings are drawn. */
  drawnIdeas: Idea[]
  /** How many more there are. */
  furtherIdeaCount: number
}
