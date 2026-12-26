import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import {buildLink} from '../testing/build-link'
import {listLikelyOriginals} from './list-likely-originals'

const COLD_TEA = buildIdeaProblem({id: 'cold-tea', title: 'Tea gets cold'})
const LOST_LIDS = buildIdeaProblem({id: 'lost-lids', title: 'Lids get lost'})
const KETTLE = buildIdea({
  id: 'kettle',
  title: 'Kettle',
  problems: [COLD_TEA, LOST_LIDS]
})

describe('listLikelyOriginals', () => {
  it('puts the Ideas that share the most Problems first, then the Alternatives, each with its reason', () => {
    const alternative = buildIdea({
      id: 'samovar',
      links: [
        buildLink({
          id: 'link',
          relationship: 'alternative-to',
          linkedIdea: {id: 'kettle', title: 'Kettle'}
        })
      ]
    })
    const sharesOne = buildIdea({id: 'cosy', problems: [LOST_LIDS]})
    const sharesTwo = buildIdea({
      id: 'teapot',
      problems: [LOST_LIDS, COLD_TEA]
    })

    expect(
      listLikelyOriginals([KETTLE], [alternative, sharesOne, KETTLE, sharesTwo])
    ).toEqual([
      {idea: sharesTwo, reason: 'Shares the Problem “Tea gets cold”'},
      {idea: sharesOne, reason: 'Shares the Problem “Lids get lost”'},
      {idea: alternative, reason: 'Alternative To “Kettle”'}
    ])
  })

  it('names an Alternative that also shares a Problem once, for the Problem', () => {
    const both = buildIdea({
      id: 'samovar',
      problems: [COLD_TEA],
      links: [
        buildLink({
          id: 'link',
          relationship: 'alternative-to',
          linkedIdea: {id: 'kettle', title: 'Kettle'}
        })
      ]
    })

    expect(listLikelyOriginals([KETTLE], [both])).toEqual([
      {idea: both, reason: 'Shares the Problem “Tea gets cold”'}
    ])
  })

  it('leaves out Ideas that can not be merged and those linked in another way or to another Idea', () => {
    expect(
      listLikelyOriginals(
        [KETTLE],
        [
          buildIdea({id: 'other', stage: null, problems: [COLD_TEA]}),
          buildIdea({id: 'done', stage: 'graduated', problems: [COLD_TEA]}),
          buildIdea({
            id: 'original',
            mergedIntoTitle: 'Tea set',
            problems: [COLD_TEA]
          }),
          buildIdea({
            id: 'lamp',
            links: [
              buildLink({
                id: 'link',
                relationship: 'alternative-to',
                linkedIdea: {id: 'candle', title: 'Candle'}
              })
            ]
          }),
          buildIdea({
            id: 'lid',
            links: [
              buildLink({
                id: 'link',
                relationship: 'builds-on',
                linkedIdea: {id: 'kettle', title: 'Kettle'}
              })
            ]
          })
        ]
      )
    ).toEqual([])
  })
})
