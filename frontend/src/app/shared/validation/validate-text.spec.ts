import {graduationLinkSchema} from '@alexandria/common/graduation-link-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {titleSchema} from '@alexandria/common/title-schema'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../testing/list-error-messages'
import {validateText} from './validate-text'

const OPTIONAL_MESSAGES = {
  tooLong: 'Keep it short.',
  malformed: 'Give a web link.'
}
const MESSAGES = {empty: 'Name the kettle.', ...OPTIONAL_MESSAGES}

function validateName(
  name: string,
  messages: Parameters<typeof validateText>[2] = MESSAGES
) {
  return listErrorMessages(name, (path) => {
    validateText(path, titleSchema, messages)
  })
}

function validateLink(link: string) {
  return listErrorMessages(link, (path) => {
    validateText(path, graduationLinkSchema, MESSAGES)
  })
}

describe('validateText', () => {
  it('accepts text the schema accepts', () => {
    expect(validateName('Kettle')).toEqual([])
  })

  it('refuses empty text with the empty message', () => {
    expect(validateName('')).toEqual(['Name the kettle.'])
  })

  it('treats text of only spaces as empty', () => {
    expect(validateName('   ')).toEqual(['Name the kettle.'])
  })

  it('refuses text over the limit with the too-long message', () => {
    expect(validateName('x'.repeat(TITLE_MAX_LENGTH + 1))).toEqual([
      'Keep it short.'
    ])
  })

  it('judges the text trimmed, as it will be saved', () => {
    expect(validateName(`  ${'x'.repeat(TITLE_MAX_LENGTH)}  `)).toEqual([])
  })

  it('trims before a schema that does not trim itself', () => {
    expect(validateLink(' https://example.com/kettle ')).toEqual([])
  })

  it('refuses text of the wrong form with the malformed message', () => {
    expect(validateLink('the kettle')).toEqual(['Give a web link.'])
  })

  it('accepts empty text when no empty message is given', () => {
    expect(validateName('  ', OPTIONAL_MESSAGES)).toEqual([])
  })

  it('still judges text that is given when no empty message is given', () => {
    expect(
      validateName('x'.repeat(TITLE_MAX_LENGTH + 1), OPTIONAL_MESSAGES)
    ).toEqual(['Keep it short.'])
  })
})
