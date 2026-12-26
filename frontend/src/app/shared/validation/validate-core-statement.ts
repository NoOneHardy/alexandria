import type {SchemaPath} from '@angular/forms/signals'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
import {validateText} from './validate-text'

export function validateCoreStatement(path: SchemaPath<string>): void {
  validateText(path, coreStatementSchema, {
    empty: 'Say in a sentence what it is.',
    tooLong: `Shorten it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters.`
  })
}
