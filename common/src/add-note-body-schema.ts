import * as z from 'zod'
import {noteTextSchema} from './note-text-schema.ts'
import {versionSchema} from './version-schema.ts'

export const addNoteBodySchema = z.object({
  text: noteTextSchema,
  version: versionSchema
})

export type AddNoteBody = z.input<typeof addNoteBodySchema>
