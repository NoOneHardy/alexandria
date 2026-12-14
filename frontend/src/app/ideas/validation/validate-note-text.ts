import type {SchemaPath} from '@angular/forms/signals'
import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {noteTextSchema} from '@alexandria/common/note-text-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateNoteText(path: SchemaPath<string>): void {
  validateText(path, noteTextSchema, {
    empty: 'Write a thought, some research or a critique.',
    tooLong: `Keep it to ${String(NOTE_TEXT_MAX_LENGTH)} characters or fewer.`
  })
}
