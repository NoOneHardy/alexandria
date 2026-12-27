import type * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const removeBuildingSetSchema = ideaIdSchema.extend(
  versionBodySchema.shape
)

export type RemoveBuildingSet = z.infer<typeof removeBuildingSetSchema>
