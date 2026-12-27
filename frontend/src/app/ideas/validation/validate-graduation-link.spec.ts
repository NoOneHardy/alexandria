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

  it.each(['http://nas/wiki', 'github.com/example/tea-kettle'])(
    'accepts %s, as it will be saved',
    (link) => {
      expect(validate(link)).toEqual([])
    }
  )

  it.each(['https://', 'http://?', 'https://exa mple.com'])(
    'says that “%s” is only a part of a link',
    (link) => {
      expect(validate(link)).toEqual([
        'This link isn’t complete. Copy it again from the address bar.'
      ])
    }
  )

  it('counts the “https://” it adds towards the length', () => {
    expect(
      validate('github.com/'.padEnd(GRADUATION_LINK_MAX_LENGTH, 'x'))
    ).toEqual([
      `Keep the link to ${String(GRADUATION_LINK_MAX_LENGTH)} characters or fewer.`
    ])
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
