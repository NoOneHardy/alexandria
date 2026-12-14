import * as z from 'zod'
import {problemIdSchema} from './problem-id-schema.ts'
import {renameProblemBodySchema} from './rename-problem-body-schema.ts'

export const renameProblemSchema = problemIdSchema.extend(
  renameProblemBodySchema.shape
)

export type RenameProblem = z.infer<typeof renameProblemSchema>
