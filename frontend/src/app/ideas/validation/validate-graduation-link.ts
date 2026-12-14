import type {SchemaPath} from '@angular/forms/signals'
import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import {graduationLinkSchema} from '@alexandria/common/graduation-link-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateGraduationLink(path: SchemaPath<string>): void {
  validateText(path, graduationLinkSchema, {
    empty: 'Give the link to where the work continues.',
    tooLong: `Keep the link to ${String(GRADUATION_LINK_MAX_LENGTH)} characters or fewer.`,
    malformed: 'Give a link that starts with http or https.'
  })
}
