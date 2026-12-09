import * as z from 'zod'
import {ASSUMPTION_NOTE_MAX_LENGTH} from './assumption-note-max-length.ts'

export const assumptionNoteSchema = z
  .string()
  .trim()
  .min(1)
  .max(ASSUMPTION_NOTE_MAX_LENGTH)
