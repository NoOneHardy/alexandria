import * as z from 'zod'
import {contributionKindSchema} from './contribution-kind-schema.ts'

export const contributionSchema = z.object({
  kind: contributionKindSchema,
  body: z.string(),
  questionId: z.string().nullable(),
  assumptionId: z.string().nullable(),
  note: z.string().nullable(),
  previousBody: z.string().nullable(),
  accountId: z.string(),
  agentClientId: z.string().nullable()
})

export type Contribution = z.infer<typeof contributionSchema>
