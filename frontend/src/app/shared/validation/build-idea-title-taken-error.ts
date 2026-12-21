import type {FieldTree, ValidationError} from '@angular/forms/signals'

export function buildIdeaTitleTakenError(
  title: FieldTree<string>
): ValidationError.WithFieldTree {
  return {
    fieldTree: title,
    kind: 'taken',
    message: 'Another Idea already has this Title.'
  }
}
