import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {setScaleBodySchema} from './set-scale-body-schema.ts'

export const setScaleSchema = ideaIdSchema.extend(setScaleBodySchema.shape)

export type SetScale = z.infer<typeof setScaleSchema>
