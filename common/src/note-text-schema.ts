import * as z from 'zod'
import {NOTE_TEXT_MAX_LENGTH} from './note-text-max-length.ts'

export const noteTextSchema = z.string().trim().min(1).max(NOTE_TEXT_MAX_LENGTH)
