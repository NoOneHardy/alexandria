import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateCoreStatement} from './validate-core-statement'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateCoreStatement(path)
  })
}

describe('validateCoreStatement', () => {
  it('accepts A kettle that remembers how each person takes tea', () => {
    expect(
      validate('A kettle that remembers how each person takes tea')
    ).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Write what the Idea is.'])
  })

  it(`accepts ${String(CORE_STATEMENT_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(CORE_STATEMENT_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(CORE_STATEMENT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(CORE_STATEMENT_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
