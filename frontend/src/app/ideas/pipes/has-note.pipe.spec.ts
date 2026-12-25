import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {HasNotePipe} from './has-note.pipe'

describe('HasNotePipe', () => {
  const pipe = new HasNotePipe()
  const captured = buildContribution({kind: 'captured', body: 'A kettle'})

  it('tells an Idea with a Note from one with other changes only', () => {
    expect(
      pipe.transform(buildIdea({id: 'kettle', contributions: [captured]}))
    ).toBe(false)
    expect(
      pipe.transform(
        buildIdea({
          id: 'kettle',
          contributions: [
            captured,
            buildContribution({kind: 'note', body: 'It sings'})
          ]
        })
      )
    ).toBe(true)
  })
})
