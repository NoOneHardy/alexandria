import * as z from 'zod'
import {assumptionStateSchema} from './assumption-state-schema.ts'

export const assumptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  state: assumptionStateSchema,
  note: z.string().nullable()
})

export type Assumption = z.infer<typeof assumptionSchema>
