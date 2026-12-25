import type {FieldTree, ValidationError} from '@angular/forms/signals'
import {IDEA_TITLE_TAKEN_MESSAGE} from './idea-title-taken-message'

export function buildIdeaTitleTakenError(
  title: FieldTree<string>
): ValidationError.WithFieldTree {
  return {
    fieldTree: title,
    kind: 'taken',
    message: IDEA_TITLE_TAKEN_MESSAGE
  }
}
