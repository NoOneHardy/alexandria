import * as z from 'zod'
import {problemStatementSchema} from './problem-statement-schema.ts'
import {versionSchema} from './version-schema.ts'

export const rewriteProblemSchema = z.object({
  statement: problemStatementSchema,
  version: versionSchema
})

export type RewriteProblem = z.infer<typeof rewriteProblemSchema>
