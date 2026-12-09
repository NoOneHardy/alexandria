import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {problemIdSchema} from './problem-id-schema.ts'

export const ideaAndProblemPathSchema = z.object({
  ...ideaIdSchema.shape,
  ...problemIdSchema.shape
})
