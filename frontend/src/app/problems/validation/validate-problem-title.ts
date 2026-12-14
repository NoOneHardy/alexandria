import type {SchemaPath} from '@angular/forms/signals'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {titleSchema} from '@alexandria/common/title-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateProblemTitle(path: SchemaPath<string>): void {
  validateText(path, titleSchema, {
    empty: 'Name the Problem in a few words.',
    tooLong: `Keep it to ${String(TITLE_MAX_LENGTH)} characters or fewer.`
  })
}
