import * as z from 'zod'
import {AGENT_HAND_OFF_BRIEF_MAX_LENGTH} from './agent-hand-off-brief-max-length.ts'

export const agentHandOffBriefTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(AGENT_HAND_OFF_BRIEF_MAX_LENGTH)
