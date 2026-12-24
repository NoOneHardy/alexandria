import * as z from 'zod'

export const contributionKindSchema = z.enum([
  'captured',
  'merged',
  'title-changed',
  'core-statement-rewritten',
  'core-statement-proposal-approved',
  'core-statement-proposal-rejected',
  'merge-proposal-approved',
  'merge-proposal-rejected',
  'type-changed',
  'question-added',
  'question-edited',
  'question-answered',
  'question-reopened',
  'blocking-changed',
  'assumption-added',
  'assumption-edited',
  'assumption-state-changed',
  'assumption-note-changed',
  'problem-linked',
  'problem-unlinked',
  'link-added',
  'link-removed',
  'stage-changed',
  'scale-set',
  'first-step-set',
  'first-step-cleared',
  'graduated',
  'hand-off-brief-attached',
  'building-set-changed',
  'note'
])

export type ContributionKind = z.infer<typeof contributionKindSchema>
