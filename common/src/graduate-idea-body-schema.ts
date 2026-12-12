import * as z from 'zod'
import {graduationLinkSchema} from './graduation-link-schema.ts'
import {versionSchema} from './version-schema.ts'

export const graduateIdeaBodySchema = z.object({
  link: graduationLinkSchema,
  version: versionSchema
})

export type GraduateIdeaBody = z.infer<typeof graduateIdeaBodySchema>
