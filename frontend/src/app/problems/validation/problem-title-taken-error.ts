import type {FieldTree, ValidationError} from '@angular/forms/signals'

export function problemTitleTakenError(
  title: FieldTree<string>
): ValidationError.WithFieldTree {
  return {
    fieldTree: title,
    kind: 'taken',
    message: 'Another Problem already has this Title.'
  }
}
