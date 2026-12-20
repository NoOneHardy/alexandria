import * as z from 'zod'
import {linkTypeSchema} from './link-type-schema.ts'
import {versionSchema} from './version-schema.ts'

export const addLinkBodySchema = z.object({
  type: linkTypeSchema,
  linkedIdeaId: z.string(),
  version: versionSchema
})

export type AddLinkBody = z.infer<typeof addLinkBodySchema>
