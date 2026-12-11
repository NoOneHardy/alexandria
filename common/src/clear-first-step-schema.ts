import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionSchema} from './version-schema.ts'

export const clearFirstStepSchema = ideaIdSchema.extend({
  version: versionSchema
})

export type ClearFirstStep = z.infer<typeof clearFirstStepSchema>
