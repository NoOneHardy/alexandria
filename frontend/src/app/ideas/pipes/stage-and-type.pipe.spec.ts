import {describe, expect, it} from 'vitest'
import {StageAndTypePipe} from './stage-and-type.pipe'

describe('StageAndTypePipe', () => {
  const pipe = new StageAndTypePipe()

  it('names the stage and the Idea Type', () => {
    expect(
      pipe.transform({
        stage: 'shaped',
        shelvedFrom: null,
        ideaType: 'creative-work'
      })
    ).toBe('Shaped · Creative Work')
  })

  it('says where a Shelved Idea was', () => {
    expect(
      pipe.transform({
        stage: 'shelved',
        shelvedFrom: 'explored',
        ideaType: 'software'
      })
    ).toBe('Shelved, was Explored · Software')
  })

  it('names only the Idea Type outside the Lifecycle', () => {
    expect(
      pipe.transform({stage: null, shelvedFrom: null, ideaType: 'other'})
    ).toBe('Other')
  })
})
