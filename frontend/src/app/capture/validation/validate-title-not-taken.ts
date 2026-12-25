import {type SchemaPath, validate} from '@angular/forms/signals'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../shared/validation/idea-title-taken-message'

export function validateTitleNotTaken(
  path: SchemaPath<string>,
  isTaken: (title: string) => boolean
): void {
  validate(path, ({value}) =>
    isTaken(value())
      ? {kind: 'taken', message: IDEA_TITLE_TAKEN_MESSAGE}
      : undefined
  )
}
