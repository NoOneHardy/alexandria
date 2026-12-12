import * as z from 'zod'
import {addNoteBodySchema} from './add-note-body-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'

export const addNoteSchema = ideaIdSchema.extend(addNoteBodySchema.shape)

export type AddNote = z.infer<typeof addNoteSchema>
