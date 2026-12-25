import {required, type SchemaPath} from '@angular/forms/signals'
import type {IdeaType} from '@alexandria/common/idea-type-schema'

export function requireIdeaType(path: SchemaPath<IdeaType | null>): void {
  required(path, {message: 'Choose an Idea Type.'})
}
