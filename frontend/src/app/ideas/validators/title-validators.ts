import {type ValidatorFn, Validators} from '@angular/forms'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {trimmedMaxLength} from './trimmed-max-length'

export const TITLE_VALIDATORS: ValidatorFn[] = [
  (control) => Validators.required(control),
  Validators.pattern(/\S/),
  trimmedMaxLength(TITLE_MAX_LENGTH)
]
