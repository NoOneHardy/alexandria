import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const shelveIdeaSchema = ideaIdSchema.extend(versionBodySchema.shape)

export type ShelveIdea = z.infer<typeof shelveIdeaSchema>
