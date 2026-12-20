import * as z from 'zod'
import {agentHandOffBriefTextSchema} from './agent-hand-off-brief-text-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionSchema} from './version-schema.ts'

export const attachHandOffBriefSchema = ideaIdSchema.extend({
  handOffBrief: agentHandOffBriefTextSchema,
  version: versionSchema
})

export type AttachHandOffBrief = z.infer<typeof attachHandOffBriefSchema>
