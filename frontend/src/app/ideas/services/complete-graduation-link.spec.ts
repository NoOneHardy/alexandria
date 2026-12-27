import {describe, expect, it} from 'vitest'
import {completeGraduationLink} from './complete-graduation-link'

describe('completeGraduationLink', () => {
  it.each([
    ['github.com/example/kettle', 'https://github.com/example/kettle'],
    ['  www.example.com ', 'https://www.example.com'],
    [
      'example.com:8080/board?tab=1#top',
      'https://example.com:8080/board?tab=1#top'
    ],
    ['example.com?tab=1', 'https://example.com?tab=1'],
    ['bücher.example', 'https://bücher.example']
  ])('adds “https://” to %s', (typed, link) => {
    expect(completeGraduationLink(typed)).toBe(link)
  })

  it.each([
    'https://example.com',
    'HTTP://nas/wiki',
    'ftp://example.com/kettle',
    'mailto:ada@example.com',
    'javascript:alert(1)',
    'ada@example.com',
    'the board',
    'nas/wiki',
    ''
  ])('leaves “%s” as it is', (typed) => {
    expect(completeGraduationLink(typed)).toBe(typed)
  })
})
