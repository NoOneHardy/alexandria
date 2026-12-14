import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateAssumptionText} from './validate-assumption-text'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateAssumptionText(path)
  })
}

describe('validateAssumptionText', () => {
  it('accepts People drink tea every day', () => {
    expect(validate('People drink tea every day')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Write what the Idea takes for granted.'])
  })

  it(`accepts ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(ASSUMPTION_TEXT_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
