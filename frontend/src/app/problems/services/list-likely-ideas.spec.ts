import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildProblem} from '../../shared/testing/build-problem'
import {listLikelyIdeas} from './list-likely-ideas'

const TEA = buildProblem({
  id: 'tea',
  title: 'Cold tea',
  statement: 'The kettle cools down before anyone drinks'
})
const LINKED_TEA = {id: TEA.id, title: TEA.title, statement: TEA.statement}
const LINKED_LAMP = {id: 'lamp', title: 'Bright lamp', statement: 'Too bright'}
const KETTLE = buildIdea({
  id: 'kettle',
  title: 'Kettle for tea',
  coreStatement: 'It keeps tea warm',
  problems: [LINKED_LAMP]
})
const BIKE = buildIdea({
  id: 'bike',
  title: 'Folding bike',
  coreStatement: 'It fits under a desk'
})

describe('listLikelyIdeas', () => {
  it('lists Ideas that share words first, then those without a Problem by Title', () => {
    const atlas = buildIdea({
      id: 'atlas',
      title: 'Atlas',
      coreStatement: 'Maps'
    })

    expect(listLikelyIdeas(TEA, [BIKE, KETTLE, atlas])).toEqual([
      {ideaId: 'kettle', reason: 'Similar words'},
      {ideaId: 'atlas', reason: 'Has no Problem yet'},
      {ideaId: 'bike', reason: 'Has no Problem yet'}
    ])
  })

  it('lists a similar Idea without a Problem once', () => {
    expect(listLikelyIdeas(TEA, [{...KETTLE, problems: []}])).toEqual([
      {ideaId: 'kettle', reason: 'Similar words'}
    ])
  })

  it('leaves out Ideas that are linked already or were merged', () => {
    const linked = {...KETTLE, problems: [LINKED_TEA]}
    const merged = {...BIKE, mergedIntoTitle: 'City bike'}

    expect(listLikelyIdeas(TEA, [linked, merged])).toEqual([])
  })

  it('leaves out Ideas outside the Lifecycle and those with another Problem, as they miss none', () => {
    const outside = {...BIKE, ideaType: 'other' as const, stage: null}
    const addressing = {...BIKE, id: 'trike', problems: [LINKED_LAMP]}

    expect(listLikelyIdeas(TEA, [outside, addressing])).toEqual([])
  })
})
