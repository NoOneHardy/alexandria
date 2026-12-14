import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateGraduationLink} from './validate-graduation-link'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateGraduationLink(path)
  })
}

describe('validateGraduationLink', () => {
  it('accepts https://github.com/example/tea-kettle', () => {
    expect(validate('https://github.com/example/tea-kettle')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual([
      'Give the link to where the work continues.'
    ])
  })

  it('refuses text that is not an http(s) link', () => {
    expect(validate('ftp://example.com/tea-kettle')).toEqual([
      'Give a link that starts with http or https.'
    ])
  })

  it(`refuses a link over ${String(GRADUATION_LINK_MAX_LENGTH)} characters`, () => {
    expect(
      validate(
        'https://github.com/example/tea-kettle'.padEnd(
          GRADUATION_LINK_MAX_LENGTH + 1,
          'x'
        )
      )
    ).toEqual([
      `Keep the link to ${String(GRADUATION_LINK_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
