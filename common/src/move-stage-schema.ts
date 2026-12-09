import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {moveStageBodySchema} from './move-stage-body-schema.ts'

export const moveStageSchema = ideaIdSchema.extend(moveStageBodySchema.shape)

export type MoveStage = z.infer<typeof moveStageSchema>
