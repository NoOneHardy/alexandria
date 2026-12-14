import type {SchemaPath} from '@angular/forms/signals'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {assumptionTextSchema} from '@alexandria/common/assumption-text-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateAssumptionText(path: SchemaPath<string>): void {
  validateText(path, assumptionTextSchema, {
    empty: 'Write what the Idea takes for granted.',
    tooLong: `Keep it to ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters or fewer.`
  })
}
