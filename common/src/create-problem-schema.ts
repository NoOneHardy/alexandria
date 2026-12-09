import * as z from 'zod'
import {problemStatementSchema} from './problem-statement-schema.ts'

export const createProblemSchema = z.object({
  statement: problemStatementSchema
})

export type CreateProblem = z.infer<typeof createProblemSchema>
