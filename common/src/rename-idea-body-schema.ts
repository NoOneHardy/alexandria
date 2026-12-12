import * as z from 'zod'
import {titleSchema} from './title-schema.ts'
import {versionSchema} from './version-schema.ts'

export const renameIdeaBodySchema = z.object({
  title: titleSchema,
  version: versionSchema
})

export type RenameIdeaBody = z.input<typeof renameIdeaBodySchema>
