import {required, type SchemaPath} from '@angular/forms/signals'
import type {Scale} from '@alexandria/common/scale-schema'

export function requireScale(path: SchemaPath<Scale | null>): void {
  required(path, {message: 'Choose a Scale.'})
}
