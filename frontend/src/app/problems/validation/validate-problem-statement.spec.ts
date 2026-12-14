import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateProblemStatement} from './validate-problem-statement'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateProblemStatement(path)
  })
}

describe('validateProblemStatement', () => {
  it('accepts Tea goes cold before anyone drinks it', () => {
    expect(validate('Tea goes cold before anyone drinks it')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Write what the Problem is.'])
  })

  it(`accepts ${String(PROBLEM_STATEMENT_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(PROBLEM_STATEMENT_MAX_LENGTH)} `)).toEqual(
      []
    )
  })

  it(`refuses text over ${String(PROBLEM_STATEMENT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(PROBLEM_STATEMENT_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(PROBLEM_STATEMENT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
