import * as z from 'zod'

export const contributionKindSchema = z.enum([
  'captured',
  'question',
  'assumption'
])

export type ContributionKind = z.infer<typeof contributionKindSchema>
