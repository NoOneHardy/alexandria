import * as z from 'zod'
import {assumptionTextSchema} from './assumption-text-schema.ts'
import {versionSchema} from './version-schema.ts'

export const editAssumptionBodySchema = z.object({
  text: assumptionTextSchema,
  version: versionSchema
})

export type EditAssumptionBody = z.input<typeof editAssumptionBodySchema>
