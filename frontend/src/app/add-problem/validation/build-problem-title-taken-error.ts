import type {FieldTree, ValidationError} from '@angular/forms/signals'
import {PROBLEM_TITLE_TAKEN_MESSAGE} from '../../shared/validation/problem-title-taken-message'

export function buildProblemTitleTakenError(
  title: FieldTree<string>
): ValidationError.WithFieldTree {
  return {
    fieldTree: title,
    kind: 'taken',
    message: PROBLEM_TITLE_TAKEN_MESSAGE
  }
}
