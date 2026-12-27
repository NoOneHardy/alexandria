import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildLink} from '../testing/build-link'
import {StayingPartsPipe} from './staying-parts.pipe'

const note = buildContribution({kind: 'note', body: 'It sings'})
const link = buildLink({id: 'link', relationship: 'builds-on'})

describe('StayingPartsPipe', () => {
  it.each([
    [[], [], 'The History stays here on the Idea.'],
    [[note], [], '1 Note and the History stay here on the Idea.'],
    [[], [link], '1 Link and the History stay here on the Idea.'],
    [
      [note, note],
      [link],
      '2 Notes, 1 Link and the History stay here on the Idea.'
    ]
  ])('says what Graduation leaves behind', (contributions, links, sentence) => {
    expect(
      new StayingPartsPipe().transform(
        buildIdea({id: 'kettle', contributions, links})
      )
    ).toBe(sentence)
  })
})
