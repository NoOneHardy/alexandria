import * as z from 'zod'

export const contributionKindSchema = z.enum([
  'captured',
  'question',
  'assumption',
  'problem-linked',
  'problem-unlinked'
])

export type ContributionKind = z.infer<typeof contributionKindSchema>
