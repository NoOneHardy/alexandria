import {describe, expect, it} from 'vitest'
import {findGraduationHost} from './find-graduation-host'

describe('findGraduationHost', () => {
  it.each([
    ['https://www.github.com/example/kettle', 'github.com'],
    ['github.com/example', 'github.com'],
    ['http://nas/wiki', 'nas'],
    ['', null],
    ['https://', null],
    ['the board', null],
    ['ftp://example.com', null]
  ])('of “%s” is %s', (typed, host) => {
    expect(findGraduationHost(typed)).toBe(host)
  })
})
