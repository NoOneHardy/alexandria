import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateMergeIdeas} from './validate-merge-ideas'

const KETTLE = {id: 'kettle', title: 'Kettle'}
const TEA_SET: MergeIdeasDraft = {
  ideas: [KETTLE, {id: 'teapot', title: 'Teapot'}],
  title: 'Tea set',
  coreStatement: 'Tea things that stay warm',
  ideaType: 'business'
}

function validate(change: Partial<MergeIdeasDraft>): (string | undefined)[] {
  return listErrorMessages<MergeIdeasDraft>(
    {...TEA_SET, ...change},
    (draft) => {
      validateMergeIdeas(draft, (title) =>
        title === 'Kettle' ? 'It is taken.' : null
      )
    }
  )
}

describe('validateMergeIdeas', () => {
  it('accepts two Ideas with a Title, a Core Statement and an Idea Type', () => {
    expect(validate({})).toEqual([])
  })

  it('asks for a second Idea', () => {
    expect(validate({ideas: [KETTLE]})).toEqual([
      'Choose at least one more Idea.'
    ])
    expect(validate({ideas: []})).toEqual(['Choose at least two Ideas.'])
  })

  it('asks for what is not filled in', () => {
    expect(validate({title: ' ', coreStatement: '', ideaType: null})).toEqual([
      'Give the new Idea a Title.',
      'Write a Core Statement, or use one of the texts.',
      'Choose an Idea Type.'
    ])
  })

  it('refuses a Title that is taken and a Core Statement that is too long', () => {
    expect(
      validate({
        title: 'Kettle',
        coreStatement: 'x'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)
      })
    ).toEqual([
      'It is taken.',
      `Shorten it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters.`
    ])
  })
})
