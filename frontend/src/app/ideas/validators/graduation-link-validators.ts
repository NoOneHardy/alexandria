import {type ValidatorFn, Validators} from '@angular/forms'
import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import {graduationLinkSchema} from '@alexandria/common/graduation-link-schema'
import {trimmedMaxLength} from './trimmed-max-length'

export const GRADUATION_LINK_VALIDATORS: ValidatorFn[] = [
  (control) => Validators.required(control),
  trimmedMaxLength(GRADUATION_LINK_MAX_LENGTH),
  (control) => {
    if (typeof control.value !== 'string') return null
    const link = control.value.trim()
    return link === '' ||
      link.length > GRADUATION_LINK_MAX_LENGTH ||
      graduationLinkSchema.safeParse(link).success
      ? null
      : {graduationLink: true}
  }
]
