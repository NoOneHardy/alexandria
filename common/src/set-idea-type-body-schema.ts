import * as z from 'zod'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {versionSchema} from './version-schema.ts'

export const setIdeaTypeBodySchema = z.object({
  ideaType: ideaTypeSchema,
  version: versionSchema
})

export type SetIdeaTypeBody = z.input<typeof setIdeaTypeBodySchema>
