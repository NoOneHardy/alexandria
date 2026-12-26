import {describe, expect, it} from 'vitest'
import {buildProblem} from '../testing/build-problem'
import {createSimilarProblemsFinder} from './create-similar-problems-finder'

const MEDICINE = buildProblem({
  id: 'medicine',
  title: 'Forgotten medicine',
  statement: 'People skip a pill because nothing reminds them.'
})
const PILLS = buildProblem({
  id: 'pills',
  title: 'Too many pills',
  statement: 'Nobody knows which medicine to take in the morning.'
})
const KITCHEN = buildProblem({
  id: 'kitchen',
  title: 'Loud kitchen',
  statement: 'The kettle wakes the flat.'
})
const PROBLEMS = [KITCHEN, PILLS, MEDICINE]

function findIds(
  text: {title?: string; statement?: string},
  problems = PROBLEMS
): string[] {
  return createSimilarProblemsFinder(problems)({
    title: '',
    statement: '',
    ...text
  }).map(({entry}) => entry.id)
}

describe('createSimilarProblemsFinder', () => {
  it('finds nothing for an empty form or for words that no Problem has', () => {
    expect(findIds({})).toEqual([])
    expect(findIds({title: 'Violin school'})).toEqual([])
  })

  it('finds a Problem by its Title, whatever its case, accents and plural', () => {
    expect(findIds({title: 'KITCHÉNS'})).toEqual(['kitchen'])
  })

  it('finds a Problem by several words of its statement, but not by one', () => {
    expect(findIds({statement: 'The flat is cold'})).toEqual([])
    expect(findIds({statement: 'A kettle that wakes everyone'})).toEqual([
      'kitchen'
    ])
  })

  it('puts the closest Problem first', () => {
    expect(
      findIds({
        title: 'Medicine is forgotten',
        statement: 'A pill at noon slips my mind'
      })
    ).toEqual(['medicine', 'pills'])
  })

  it('finds no more than three', () => {
    const lamps = ['Desk', 'Floor', 'Street', 'Garden'].map((kind) =>
      buildProblem({id: kind, title: `${kind} lamp`})
    )

    expect(
      findIds({title: 'Desk floor street garden lamp'}, lamps)
    ).toHaveLength(3)
  })
})
