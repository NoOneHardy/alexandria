import {type ValidatorFn, Validators} from '@angular/forms'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {trimmedMaxLength} from './trimmed-max-length'

export const CORE_STATEMENT_VALIDATORS: ValidatorFn[] = [
  (control) => Validators.required(control),
  Validators.pattern(/\S/),
  trimmedMaxLength(CORE_STATEMENT_MAX_LENGTH)
]
