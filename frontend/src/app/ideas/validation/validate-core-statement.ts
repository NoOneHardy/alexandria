import type {SchemaPath} from '@angular/forms/signals'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateCoreStatement(path: SchemaPath<string>): void {
  validateText(path, coreStatementSchema, {
    empty: 'Write what the Idea is.',
    tooLong: `Keep it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters or fewer.`
  })
}
