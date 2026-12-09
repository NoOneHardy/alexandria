import * as z from 'zod'

export const contributionKindSchema = z.enum([
  'captured',
  'question-added',
  'question-edited',
  'question-answered',
  'question-reopened',
  'blocking-changed',
  'assumption',
  'problem-linked',
  'problem-unlinked',
  'stage-changed'
])

export type ContributionKind = z.infer<typeof contributionKindSchema>
