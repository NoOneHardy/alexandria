import {applyEach, schema} from '@angular/forms/signals'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {assumptionTextSchema} from '@alexandria/common/assumption-text-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {questionTextSchema} from '@alexandria/common/question-text-schema'
import {validateText} from '../../shared/validation/validate-text'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import {requireIdeaType} from '../../shared/validation/require-idea-type'
import {validateCoreStatement} from '../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../shared/validation/validate-idea-title'

// A blank entry is dropped when the Idea is captured, so entries may be empty.
export const captureIdeaFormSchema = schema<CaptureIdeaDraft>((draft) => {
  validateIdeaTitle(draft.title)
  validateCoreStatement(draft.coreStatement)
  requireIdeaType(draft.ideaType)
  applyEach(draft.questions, (question) => {
    validateText(question.text, questionTextSchema, {
      tooLong: `Keep each Question to ${String(QUESTION_TEXT_MAX_LENGTH)} characters or fewer.`
    })
  })
  applyEach(draft.assumptions, (assumption) => {
    validateText(assumption.text, assumptionTextSchema, {
      tooLong: `Keep each Assumption to ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters or fewer.`
    })
  })
})
