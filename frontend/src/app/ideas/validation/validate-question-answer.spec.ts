import {QUESTION_ANSWER_MAX_LENGTH} from '@alexandria/common/question-answer-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateQuestionAnswer} from './validate-question-answer'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateQuestionAnswer(path)
  })
}

describe('validateQuestionAnswer', () => {
  it('accepts The whole office', () => {
    expect(validate('The whole office')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual(['Write the answer.'])
  })

  it(`accepts ${String(QUESTION_ANSWER_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(QUESTION_ANSWER_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(QUESTION_ANSWER_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(QUESTION_ANSWER_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(QUESTION_ANSWER_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
