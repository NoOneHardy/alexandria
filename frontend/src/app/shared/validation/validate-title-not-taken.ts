import {type SchemaPath, validate} from '@angular/forms/signals'

export function validateTitleNotTaken(
  path: SchemaPath<string>,
  isTaken: (title: string) => boolean,
  message: string
): void {
  validate(path, ({value}) =>
    isTaken(value()) ? {kind: 'taken', message} : undefined
  )
}
