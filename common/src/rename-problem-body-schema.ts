import * as z from 'zod'
import {titleSchema} from './title-schema.ts'
import {versionSchema} from './version-schema.ts'

export const renameProblemBodySchema = z.object({
  title: titleSchema,
  version: versionSchema
})

export type RenameProblemBody = z.input<typeof renameProblemBodySchema>
