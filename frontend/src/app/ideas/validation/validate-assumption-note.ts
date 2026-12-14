import type {SchemaPath} from '@angular/forms/signals'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import {assumptionNoteSchema} from '@alexandria/common/assumption-note-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateAssumptionNote(path: SchemaPath<string>): void {
  validateText(path, assumptionNoteSchema, {
    tooLong: `Keep it to ${String(ASSUMPTION_NOTE_MAX_LENGTH)} characters or fewer.`
  })
}
