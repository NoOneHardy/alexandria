import type {SchemaPath} from '@angular/forms/signals'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {problemStatementSchema} from '@alexandria/common/problem-statement-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateProblemStatement(path: SchemaPath<string>): void {
  validateText(path, problemStatementSchema, {
    empty: 'Write what the Problem is.',
    tooLong: `Keep it to ${String(PROBLEM_STATEMENT_MAX_LENGTH)} characters or fewer.`
  })
}
