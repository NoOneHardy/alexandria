import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {versionSchema} from './version-schema.ts'

export const rewriteCoreStatementBodySchema = z.object({
  coreStatement: coreStatementSchema,
  version: versionSchema
})

export type RewriteCoreStatementBody = z.input<
  typeof rewriteCoreStatementBodySchema
>
