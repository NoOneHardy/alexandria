import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateFirstStep} from './validate-first-step'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateFirstStep(path)
  })
}

describe('validateFirstStep', () => {
  it('accepts Sketch the kettle lid', () => {
    expect(validate('Sketch the kettle lid')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual([
      'Write the one action that starts the work.'
    ])
  })

  it(`accepts ${String(FIRST_STEP_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(FIRST_STEP_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(FIRST_STEP_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(FIRST_STEP_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(FIRST_STEP_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
