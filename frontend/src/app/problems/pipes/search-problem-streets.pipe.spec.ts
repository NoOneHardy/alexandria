import {describe, expect, it} from 'vitest'
import type {ProblemStreet} from '../../shared/models/problem-street'
import {buildProblem} from '../../shared/testing/build-problem'
import {SearchProblemStreetsPipe} from './search-problem-streets.pipe'

function buildStreet(title: string, statement: string): ProblemStreet {
  return {
    problem: buildProblem({id: title, title, statement}),
    ideas: [],
    needs: new Map(),
    mergedOriginals: []
  }
}

const TEA = buildStreet('Cold tea', 'Tea goes cold before anyone drinks it')
const CAFE = buildStreet('Café queues', 'The line at the café is too long')

describe('SearchProblemStreetsPipe', () => {
  const pipe = new SearchProblemStreetsPipe()

  it('keeps every street while nothing is searched', () => {
    expect(pipe.transform([TEA, CAFE], '')).toEqual([TEA, CAFE])
  })

  it('keeps the streets whose Problem matches the search, in their order', () => {
    expect(pipe.transform([TEA, CAFE], 'cafe long')).toEqual([CAFE])
    expect(pipe.transform([TEA, CAFE], 'a')).toEqual([TEA, CAFE])
  })
})
