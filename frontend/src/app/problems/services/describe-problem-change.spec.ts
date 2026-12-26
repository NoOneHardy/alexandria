import {describe, expect, it} from 'vitest'
import {buildProblem} from '../../shared/testing/build-problem'
import {describeProblemChange} from './describe-problem-change'

const TEA = buildProblem({
  id: 'tea',
  title: 'Cold tea',
  statement: 'Tea goes cold'
})

describe('describeProblemChange', () => {
  it.each([
    [
      {title: 'Lukewarm tea'},
      'This Problem was renamed to “Lukewarm tea” while you had it open'
    ],
    [
      {statement: 'Nobody drinks it'},
      'The statement of this Problem was rewritten while you had it open'
    ],
    [
      {title: 'Lukewarm tea', statement: 'Nobody drinks it'},
      'This Problem was renamed to “Lukewarm tea” and its statement rewritten while you had it open'
    ],
    [{}, 'This Problem changed while you had it open']
  ])('names what changed: %o', (change, expected) => {
    expect(describeProblemChange(TEA, {...TEA, ...change, version: 2})).toBe(
      expected
    )
  })
})
