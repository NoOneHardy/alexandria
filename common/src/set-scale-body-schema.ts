import * as z from 'zod'
import {scaleSchema} from './scale-schema.ts'
import {versionSchema} from './version-schema.ts'

export const setScaleBodySchema = z.object({
  scale: scaleSchema,
  version: versionSchema
})

export type SetScaleBody = z.input<typeof setScaleBodySchema>
