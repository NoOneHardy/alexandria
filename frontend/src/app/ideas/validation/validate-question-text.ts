import type {SchemaPath} from '@angular/forms/signals'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {questionTextSchema} from '@alexandria/common/question-text-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateQuestionText(path: SchemaPath<string>): void {
  validateText(path, questionTextSchema, {
    empty: 'Write what is open.',
    tooLong: `Keep it to ${String(QUESTION_TEXT_MAX_LENGTH)} characters or fewer.`
  })
}
