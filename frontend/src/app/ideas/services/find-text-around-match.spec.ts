import {describe, expect, it} from 'vitest'
import {findTextAroundMatch} from './find-text-around-match'

describe('findTextAroundMatch', () => {
  it('cuts the text around the match, whatever its case', () => {
    expect(findTextAroundMatch('A Kettle that sings', 'kettle ')).toEqual({
      before: 'A ',
      match: 'Kettle',
      after: ' that sings'
    })
  })

  it('shortens what stands before a match far in, at a word', () => {
    expect(
      findTextAroundMatch(
        'It remembers how each person takes tea every day',
        'tea'
      )
    ).toEqual({
      before: '… person takes ',
      match: 'tea',
      after: ' every day'
    })
  })

  it('leaves a text without a match whole', () => {
    expect(findTextAroundMatch('A kettle', 'lamp')).toEqual({
      before: 'A kettle',
      match: '',
      after: ''
    })
    expect(findTextAroundMatch('A kettle', '')).toEqual({
      before: 'A kettle',
      match: '',
      after: ''
    })
  })
})
