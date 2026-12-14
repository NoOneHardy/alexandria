import type {SchemaPath} from '@angular/forms/signals'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {firstStepSchema} from '@alexandria/common/first-step-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateFirstStep(path: SchemaPath<string>): void {
  validateText(path, firstStepSchema, {
    empty: 'Write the one action that starts the work.',
    tooLong: `Keep it to ${String(FIRST_STEP_MAX_LENGTH)} characters or fewer.`
  })
}
