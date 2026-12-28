/** The addresses of what the comparison captures in the app. */
export interface ComparedContent {
  exploredIdea: string
  readyIdea: string
  graduatedIdea: string
  /** Refuted today, without a Scale, and nothing comes before it. */
  refutedIdea: string
  /** The same with an open Blocking Question, which comes first. */
  blockedIdea: string
  /** Has open, Blocking and answered Questions, Notes and Links. */
  partsIdea: string
  shelvedIdea: string
  otherIdea: string
  /** Has a Hand-off Brief by an Agent, too long to be shown whole. */
  agentBriefIdea: string
  /** An Agent handed in a Custom Building Set for it. */
  buildingSetIdea: string
  mergedIdea: string
  /** One that went into `mergedIdea`. */
  mergedOriginal: string
  /** A Merge that an Agent proposes. */
  mergeProposal: string
  /** One of the Ideas it would merge. */
  proposedIdea: string
  problem: string
  /** One without Ideas. */
  unusedProblem: string
}
