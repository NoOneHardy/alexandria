import {describe, expect, it} from 'vitest'
import {IdeaCountPipe} from './idea-count.pipe'

describe('IdeaCountPipe', () => {
  const pipe = new IdeaCountPipe()

  it('says how many Ideas there are, a single one in the singular', () => {
    expect(pipe.transform(1)).toBe('1 Idea')
    expect(pipe.transform(0)).toBe('0 Ideas')
    expect(pipe.transform(12)).toBe('12 Ideas')
  })
})
