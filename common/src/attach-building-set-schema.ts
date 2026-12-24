import type * as z from 'zod'
import {encodedBuildingModelsSchema} from './encoded-building-models-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionSchema} from './version-schema.ts'

export const attachBuildingSetSchema = ideaIdSchema.extend({
  ...encodedBuildingModelsSchema.shape,
  version: versionSchema
})

export type AttachBuildingSet = z.infer<typeof attachBuildingSetSchema>
