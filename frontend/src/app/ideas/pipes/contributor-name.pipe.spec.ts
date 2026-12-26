import {describe, expect, it} from 'vitest'
import {ContributorNamePipe} from './contributor-name.pipe'

const ADA = {accountId: 'ada', accountName: 'Ada Lovelace'}

describe('ContributorNamePipe', () => {
  const pipe = new ContributorNamePipe()

  it('says "You" of the reader', () => {
    expect(
      pipe.transform(ADA, {
        id: 'ada',
        displayName: 'Ada Lovelace',
        avatarUrl: null
      })
    ).toBe('You')
  })

  it('names any other Account, also one of the same name', () => {
    expect(
      pipe.transform(ADA, {
        id: 'other',
        displayName: 'Ada Lovelace',
        avatarUrl: null
      })
    ).toBe('Ada Lovelace')
    expect(pipe.transform(ADA, null)).toBe('Ada Lovelace')
  })
})
