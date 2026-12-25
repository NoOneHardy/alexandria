import {describe, expect, it} from 'vitest'
import {problemMatchesSearch} from './problem-matches-search.ts'

const TEA = {
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it'
}
const CAFE = {
  title: 'Café queues',
  statement: 'The line at the café is too long'
}
const JARS = {
  title: 'Unlabelled jars',
  statement: 'Nobody knows what a jar holds'
}

describe('problemMatchesSearch', () => {
  it('matches every Problem while the search is empty or only spaces', () => {
    expect(problemMatchesSearch(TEA, '')).toBe(true)
    expect(problemMatchesSearch(TEA, '   ')).toBe(true)
  })

  it('finds a word in the Title and in the statement, whatever its case', () => {
    expect(problemMatchesSearch(TEA, 'COLD')).toBe(true)
    expect(problemMatchesSearch(CAFE, 'line')).toBe(true)
    expect(problemMatchesSearch(CAFE, 'cold')).toBe(false)
  })

  it('finds words in any order, one in the Title and one in the statement', () => {
    expect(problemMatchesSearch(TEA, 'drinks cold')).toBe(true)
    expect(problemMatchesSearch(CAFE, 'long queues')).toBe(true)
  })

  it('leaves out a Problem that lacks one of the words', () => {
    expect(problemMatchesSearch(TEA, 'cold queues')).toBe(false)
    expect(problemMatchesSearch(CAFE, 'cold queues')).toBe(false)
  })

  it('finds a word with or without its accents', () => {
    expect(problemMatchesSearch(CAFE, 'cafe')).toBe(true)
    expect(problemMatchesSearch(TEA, 'téa')).toBe(true)
  })

  it('finds an accent typed as a letter and a combining mark', () => {
    expect(problemMatchesSearch(CAFE, 'cafe\u0301')).toBe(true)
  })

  it('finds a word in another form', () => {
    expect(problemMatchesSearch(JARS, 'jars')).toBe(true)
    expect(problemMatchesSearch(TEA, 'drinking')).toBe(true)
  })

  it('takes a word only as it is typed when what is left of it is short', () => {
    expect(problemMatchesSearch(TEA, 'teas')).toBe(false)
  })
})
