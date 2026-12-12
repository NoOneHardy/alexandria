import {describe, expect, it} from 'vitest'
import {ideaMatchesSearch} from './idea-matches-search.ts'

const IDEA = {
  title: 'Ärger lamp',
  coreStatement: 'A kettle that remembers how each person takes tea',
  firstStep: null
}

describe('ideaMatchesSearch', () => {
  it('matches every Idea for a blank or missing search', () => {
    expect(ideaMatchesSearch(IDEA, '  ')).toBe(true)
    expect(ideaMatchesSearch(IDEA, undefined)).toBe(true)
  })

  it('matches the Title, Core Statement and First Step, ignoring case and surrounding spaces', () => {
    expect(ideaMatchesSearch(IDEA, ' LAMP ')).toBe(true)
    expect(ideaMatchesSearch(IDEA, 'Kettle')).toBe(true)
    expect(
      ideaMatchesSearch({...IDEA, firstStep: 'Time the watering'}, 'water')
    ).toBe(true)
    expect(ideaMatchesSearch(IDEA, 'stove')).toBe(false)
  })

  it('ignores the case of umlauts', () => {
    expect(ideaMatchesSearch(IDEA, 'ärger')).toBe(true)
    expect(ideaMatchesSearch({...IDEA, title: 'ärger lamp'}, 'ÄRGER')).toBe(
      true
    )
  })

  it('matches an umlaut typed as a letter plus a combining mark', () => {
    expect(ideaMatchesSearch(IDEA, 'Ärger')).toBe(true)
  })
})
