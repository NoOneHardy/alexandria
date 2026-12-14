import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {requireIdeaType} from './require-idea-type'

describe('requireIdeaType', () => {
  it('accepts a choice', () => {
    expect(listErrorMessages('software', requireIdeaType)).toEqual([])
  })

  it('refuses no choice', () => {
    expect(listErrorMessages(null, requireIdeaType)).toEqual([
      'Choose an Idea Type.'
    ])
  })
})
