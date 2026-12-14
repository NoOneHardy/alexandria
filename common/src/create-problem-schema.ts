import * as z from 'zod'
import {problemStatementSchema} from './problem-statement-schema.ts'
import {titleSchema} from './title-schema.ts'

export const createProblemSchema = z.object({
  title: titleSchema,
  statement: problemStatementSchema
})

export type CreateProblem = z.infer<typeof createProblemSchema>
