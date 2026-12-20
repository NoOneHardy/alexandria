import type {SchemaPath} from '@angular/forms/signals'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {rejectionReasonSchema} from '@alexandria/common/rejection-reason-schema'
import {validateText} from '../../shared/validation/validate-text'

export function validateRejectionReason(path: SchemaPath<string>): void {
  validateText(path, rejectionReasonSchema, {
    tooLong: `Keep it to ${String(REJECTION_REASON_MAX_LENGTH)} characters or fewer.`
  })
}
