import {required, type SchemaPath} from '@angular/forms/signals'

export function requireProblem(path: SchemaPath<string | null>): void {
  required(path, {message: 'Choose a Problem to link.'})
}
