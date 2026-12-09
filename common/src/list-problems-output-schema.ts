import * as z from 'zod'
import {problemSchema} from './problem-schema.ts'

export const listProblemsOutputSchema = z.object({
  problems: z.array(problemSchema)
})

export type ListProblemsOutput = z.infer<typeof listProblemsOutputSchema>
