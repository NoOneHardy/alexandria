import type {SchemaPath} from '@angular/forms/signals'
import {QUESTION_ANSWER_MAX_LENGTH} from '@alexandria/common/question-answer-max-length'
import {questionAnswerSchema} from '@alexandria/common/question-answer-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateQuestionAnswer(path: SchemaPath<string>): void {
  validateText(path, questionAnswerSchema, {
    empty: 'Write the answer.',
    tooLong: `Keep it to ${String(QUESTION_ANSWER_MAX_LENGTH)} characters or fewer.`
  })
}
