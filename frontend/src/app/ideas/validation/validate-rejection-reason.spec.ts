import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateRejectionReason} from './validate-rejection-reason'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateRejectionReason(path)
  })
}

describe('validateRejectionReason', () => {
  it('accepts Remembering is the point of it', () => {
    expect(validate('Remembering is the point of it')).toEqual([])
  })

  it('accepts no text at all, since it is optional', () => {
    expect(validate('   ')).toEqual([])
  })

  it(`accepts ${String(REJECTION_REASON_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(REJECTION_REASON_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(REJECTION_REASON_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(REJECTION_REASON_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(REJECTION_REASON_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
