import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {requireScale} from './require-scale'

describe('requireScale', () => {
  it('accepts a choice', () => {
    expect(listErrorMessages('small', requireScale)).toEqual([])
  })

  it('refuses no choice', () => {
    expect(listErrorMessages(null, requireScale)).toEqual(['Choose a Scale.'])
  })
})
