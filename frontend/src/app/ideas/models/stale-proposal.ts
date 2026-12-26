/** An open Proposal that a Merge overtakes. */
export interface StaleProposal {
  id: string
  /** What it proposes. */
  text: string
  agentName: string
}
