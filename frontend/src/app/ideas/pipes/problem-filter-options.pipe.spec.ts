import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {ProblemFilterOptionsPipe} from './problem-filter-options.pipe'

const TEA_PROBLEM = {id: 'tea', statement: 'Tea goes cold while I work'}
const LIGHT_PROBLEM = {id: 'light', statement: 'Bright light keeps me awake'}

describe('ProblemFilterOptionsPipe', () => {
  const pipe = new ProblemFilterOptionsPipe()

  it('offers each Problem linked to an Idea once, ordered by statement', () => {
    expect(
      pipe.transform(
        [
          buildIdea({id: 'kettle', problems: [TEA_PROBLEM]}),
          buildIdea({id: 'unlinked'}),
          buildIdea({id: 'lamp', problems: [TEA_PROBLEM, LIGHT_PROBLEM]})
        ],
        null
      )
    ).toEqual([LIGHT_PROBLEM, TEA_PROBLEM])
  })

  it('keeps offering the chosen Problem once no Idea links it, without a statement', () => {
    expect(
      pipe.transform(
        [buildIdea({id: 'lamp', problems: [LIGHT_PROBLEM]})],
        'tea'
      )
    ).toEqual([LIGHT_PROBLEM, {id: 'tea', statement: null}])
  })

  it('offers the chosen Problem only once while an Idea still links it', () => {
    expect(
      pipe.transform(
        [buildIdea({id: 'kettle', problems: [TEA_PROBLEM]})],
        'tea'
      )
    ).toEqual([TEA_PROBLEM])
  })
})
