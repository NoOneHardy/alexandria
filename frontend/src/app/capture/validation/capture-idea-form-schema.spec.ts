import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import {captureIdeaFormSchema} from './capture-idea-form-schema'

const KETTLE_DRAFT: CaptureIdeaDraft = {
  title: 'Tea-minded kettle',
  coreStatement: 'A kettle that remembers how each person takes tea',
  ideaType: 'software',
  scale: null,
  problems: [],
  links: [],
  questions: [{text: 'Who shares the kettle?'}],
  assumptions: [{text: 'People drink tea every day'}]
}

function validate(change: Partial<CaptureIdeaDraft>): (string | undefined)[] {
  return listErrorMessages({...KETTLE_DRAFT, ...change}, captureIdeaFormSchema)
}

describe('captureIdeaFormSchema', () => {
  it('accepts a complete draft', () => {
    expect(validate({})).toEqual([])
  })

  it('applies the Title and Core Statement rules', () => {
    expect(validate({title: ' ', coreStatement: ''})).toEqual([
      'Name the Idea in a few words.',
      'Write what the Idea is.'
    ])
  })

  it('asks for an Idea Type while none is chosen', () => {
    expect(validate({ideaType: null})).toEqual(['Choose an Idea Type.'])
  })

  it('accepts blank entries, which are dropped on capture', () => {
    expect(
      validate({questions: [{text: ' '}], assumptions: [{text: ''}]})
    ).toEqual([])
  })

  it('refuses a Question over the limit', () => {
    expect(
      validate({questions: [{text: 'x'.repeat(QUESTION_TEXT_MAX_LENGTH + 1)}]})
    ).toEqual([
      `Keep each Question to ${String(QUESTION_TEXT_MAX_LENGTH)} characters or fewer.`
    ])
  })

  it('refuses an Assumption over the limit', () => {
    expect(
      validate({
        assumptions: [{text: 'x'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1)}]
      })
    ).toEqual([
      `Keep each Assumption to ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
