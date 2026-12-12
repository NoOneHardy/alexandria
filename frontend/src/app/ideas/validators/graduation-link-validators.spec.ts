import {FormControl} from '@angular/forms'
import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import {describe, expect, it} from 'vitest'
import {GRADUATION_LINK_VALIDATORS} from './graduation-link-validators'

function validate(link: string): string[] {
  return Object.keys(
    new FormControl(link, {validators: GRADUATION_LINK_VALIDATORS}).errors ?? {}
  )
}

describe('GRADUATION_LINK_VALIDATORS', () => {
  it.each([
    'https://github.com/example/tea-kettle',
    'http://tea.example.com/kettle',
    ' https://github.com/example/tea-kettle '
  ])('accepts %j', (link) => {
    expect(validate(link)).toEqual([])
  })

  it('refuses a missing link', () => {
    expect(validate('')).toEqual(['required'])
  })

  it.each([
    'the kettle repository',
    'ftp://example.com/tea-kettle',
    'mailto:tea@example.com'
  ])('refuses %j, which is not an http(s) link', (link) => {
    expect(validate(link)).toEqual(['graduationLink'])
  })

  it(`refuses a link over ${String(GRADUATION_LINK_MAX_LENGTH)} characters as too long`, () => {
    expect(
      validate(
        'https://github.com/example/tea-kettle'.padEnd(
          GRADUATION_LINK_MAX_LENGTH + 1,
          'x'
        )
      )
    ).toEqual(['maxlength'])
  })
})
