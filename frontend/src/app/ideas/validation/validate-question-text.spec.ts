import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateQuestionText} from './validate-question-text'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateQuestionText(path)
  })
}

describe('validateQuestionText', () => {
  it('accepts Who shares the kettle?', () => {
    expect(validate('Who shares the kettle?')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Write what is open.'])
  })

  it(`accepts ${String(QUESTION_TEXT_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(QUESTION_TEXT_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(QUESTION_TEXT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(QUESTION_TEXT_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(QUESTION_TEXT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
