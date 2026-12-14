import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {rewriteCoreStatementBodySchema} from './rewrite-core-statement-body-schema.ts'

export const rewriteCoreStatementSchema = ideaIdSchema.extend(
  rewriteCoreStatementBodySchema.shape
)

export type RewriteCoreStatement = z.infer<typeof rewriteCoreStatementSchema>
