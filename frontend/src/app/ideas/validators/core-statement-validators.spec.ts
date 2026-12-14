import {FormControl} from '@angular/forms'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {describe, expect, it} from 'vitest'
import {CORE_STATEMENT_VALIDATORS} from './core-statement-validators'

function validate(coreStatement: string): string[] {
  return Object.keys(
    new FormControl(coreStatement, {validators: CORE_STATEMENT_VALIDATORS})
      .errors ?? {}
  )
}

describe('CORE_STATEMENT_VALIDATORS', () => {
  it('accepts a sentence that says what the Idea is', () => {
    expect(
      validate('A kettle that remembers how each person takes tea')
    ).toEqual([])
  })

  it('refuses a missing Core Statement', () => {
    expect(validate('')).toEqual(['required'])
  })

  it('refuses a Core Statement of only whitespace', () => {
    expect(validate('   ')).toEqual(['pattern'])
  })

  it(`accepts ${String(CORE_STATEMENT_MAX_LENGTH)} characters with whitespace around them, since it is trimmed`, () => {
    expect(validate(` ${'x'.repeat(CORE_STATEMENT_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses a Core Statement over ${String(CORE_STATEMENT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(CORE_STATEMENT_MAX_LENGTH + 1))).toEqual([
      'maxlength'
    ])
  })
})
