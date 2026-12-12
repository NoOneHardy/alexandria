import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {CollectLinkedProblemsPipe} from './collect-linked-problems.pipe'

const TEA_PROBLEM = {id: 'tea', statement: 'Tea goes cold while I work'}
const LIGHT_PROBLEM = {id: 'light', statement: 'Bright light keeps me awake'}

describe('CollectLinkedProblemsPipe', () => {
  const pipe = new CollectLinkedProblemsPipe()

  it('collects each Problem linked to an Idea once, ordered by statement', () => {
    expect(
      pipe.transform([
        buildIdea({id: 'kettle', problems: [TEA_PROBLEM]}),
        buildIdea({id: 'unlinked'}),
        buildIdea({id: 'lamp', problems: [TEA_PROBLEM, LIGHT_PROBLEM]})
      ])
    ).toEqual([LIGHT_PROBLEM, TEA_PROBLEM])
  })
})
