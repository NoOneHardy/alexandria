import {describe, expect, it} from 'vitest'
import {WordChangesPipe} from './word-changes.pipe'

describe('WordChangesPipe', () => {
  const pipe = new WordChangesPipe()

  it('keeps a text that stayed the same in one piece', () => {
    expect(pipe.transform('A quiet kettle', 'A quiet kettle')).toEqual([
      {kind: 'kept', text: 'A quiet kettle'}
    ])
  })

  it('names replaced words as removed first and then as added', () => {
    expect(
      pipe.transform(
        'A kettle that remembers how you take tea',
        'A kettle that learns how you take coffee and tea'
      )
    ).toEqual([
      {kind: 'kept', text: 'A kettle that'},
      {kind: 'removed', text: 'remembers'},
      {kind: 'added', text: 'learns'},
      {kind: 'kept', text: 'how you take'},
      {kind: 'added', text: 'coffee and'},
      {kind: 'kept', text: 'tea'}
    ])
  })

  it('keeps nothing of two texts without a word in common', () => {
    expect(pipe.transform('Boil water', 'Brew tea')).toEqual([
      {kind: 'removed', text: 'Boil water'},
      {kind: 'added', text: 'Brew tea'}
    ])
  })

  it('takes no notice of line breaks and repeated spaces', () => {
    expect(pipe.transform('A quiet\nkettle', 'A  quiet kettle')).toEqual([
      {kind: 'kept', text: 'A quiet kettle'}
    ])
  })
})
