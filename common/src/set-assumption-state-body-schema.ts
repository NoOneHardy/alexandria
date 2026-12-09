import * as z from 'zod'
import {assumptionNoteSchema} from './assumption-note-schema.ts'
import {assumptionStateSchema} from './assumption-state-schema.ts'
import {versionSchema} from './version-schema.ts'

export const setAssumptionStateBodySchema = z.object({
  state: assumptionStateSchema,
  note: assumptionNoteSchema.optional(),
  version: versionSchema
})

export type SetAssumptionStateBody = z.input<
  typeof setAssumptionStateBodySchema
>
