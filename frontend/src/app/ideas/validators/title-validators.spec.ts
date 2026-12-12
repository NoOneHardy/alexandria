import {FormControl} from '@angular/forms'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {describe, expect, it} from 'vitest'
import {TITLE_VALIDATORS} from './title-validators'

function validate(title: string): string[] {
  return Object.keys(
    new FormControl(title, {validators: TITLE_VALIDATORS}).errors ?? {}
  )
}

describe('TITLE_VALIDATORS', () => {
  it('accepts a Title of a few words', () => {
    expect(validate('Tea-minded kettle')).toEqual([])
  })

  it('refuses a missing Title', () => {
    expect(validate('')).toEqual(['required'])
  })

  it('refuses a Title of only whitespace', () => {
    expect(validate('   ')).toEqual(['pattern'])
  })

  it(`accepts ${String(TITLE_MAX_LENGTH)} characters with whitespace around them, since it is trimmed`, () => {
    expect(validate(` ${'x'.repeat(TITLE_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses a Title over ${String(TITLE_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(TITLE_MAX_LENGTH + 1))).toEqual(['maxlength'])
  })
})
