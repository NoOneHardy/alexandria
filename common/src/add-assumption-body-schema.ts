import * as z from 'zod'
import {assumptionTextSchema} from './assumption-text-schema.ts'
import {versionSchema} from './version-schema.ts'

export const addAssumptionBodySchema = z.object({
  text: assumptionTextSchema,
  version: versionSchema
})

export type AddAssumptionBody = z.input<typeof addAssumptionBodySchema>
