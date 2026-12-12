import {type ValidatorFn, Validators} from '@angular/forms'
import {graduationLinkSchema} from '@alexandria/common/graduation-link-schema'

export const GRADUATION_LINK_VALIDATORS: ValidatorFn[] = [
  (control) => Validators.required(control),
  (control) =>
    typeof control.value !== 'string' ||
    control.value === '' ||
    graduationLinkSchema.safeParse(control.value.trim()).success
      ? null
      : {graduationLink: true}
]
