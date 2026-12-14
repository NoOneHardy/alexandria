import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateProblemTitle} from './validate-problem-title'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateProblemTitle(path)
  })
}

describe('validateProblemTitle', () => {
  it('accepts Cold tea', () => {
    expect(validate('Cold tea')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Name the Problem in a few words.'])
  })

  it(`accepts ${String(TITLE_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(TITLE_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(TITLE_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(TITLE_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(TITLE_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
