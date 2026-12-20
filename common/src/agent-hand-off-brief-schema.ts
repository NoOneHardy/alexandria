import * as z from 'zod'
import {agentHandOffBriefTextSchema} from './agent-hand-off-brief-text-schema.ts'

export const agentHandOffBriefSchema = z.object({
  text: agentHandOffBriefTextSchema,
  agentName: z.string()
})

export type AgentHandOffBrief = z.infer<typeof agentHandOffBriefSchema>
