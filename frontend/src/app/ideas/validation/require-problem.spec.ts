import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {requireProblem} from './require-problem'

describe('requireProblem', () => {
  it('accepts a choice', () => {
    expect(listErrorMessages('kettle-problem', requireProblem)).toEqual([])
  })

  it('refuses no choice', () => {
    expect(listErrorMessages(null, requireProblem)).toEqual([
      'Choose a Problem to link.'
    ])
  })
})
