import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {ProblemFilterOptionsPipe} from './problem-filter-options.pipe'

const TEA_PROBLEM = {
  id: 'tea',
  title: 'Cold tea',
  statement: 'Tea goes cold while I work'
}
const LIGHT_PROBLEM = {
  id: 'light',
  title: 'Sleepless nights',
  statement: 'Bright light keeps me awake'
}
const TEA_OPTION = {id: 'tea', title: 'Cold tea'}
const LIGHT_OPTION = {id: 'light', title: 'Sleepless nights'}

describe('ProblemFilterOptionsPipe', () => {
  const pipe = new ProblemFilterOptionsPipe()

  it('offers each Problem linked to an Idea once, ordered by Title', () => {
    expect(
      pipe.transform(
        [
          buildIdea({id: 'kettle', problems: [TEA_PROBLEM]}),
          buildIdea({id: 'unlinked'}),
          buildIdea({id: 'lamp', problems: [LIGHT_PROBLEM, TEA_PROBLEM]})
        ],
        null
      )
    ).toEqual([TEA_OPTION, LIGHT_OPTION])
  })

  it('keeps offering the chosen Problem once no Idea links it, without a Title', () => {
    expect(
      pipe.transform(
        [buildIdea({id: 'lamp', problems: [LIGHT_PROBLEM]})],
        'tea'
      )
    ).toEqual([LIGHT_OPTION, {id: 'tea', title: null}])
  })

  it('offers the chosen Problem only once while an Idea still links it', () => {
    expect(
      pipe.transform(
        [buildIdea({id: 'kettle', problems: [TEA_PROBLEM]})],
        'tea'
      )
    ).toEqual([TEA_OPTION])
  })
})
