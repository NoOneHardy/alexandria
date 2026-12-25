import {describe, expect, it} from 'vitest'
import {LinkHostPipe} from './link-host.pipe'

describe('LinkHostPipe', () => {
  const pipe = new LinkHostPipe()

  it('names the site a link leads to, without its www', () => {
    expect(pipe.transform('https://www.github.com/ada/tea-timer?tab=1')).toBe(
      'github.com'
    )
    expect(pipe.transform('http://nas:8080/wiki')).toBe('nas:8080')
  })

  it('gives back what is no link as it is', () => {
    expect(pipe.transform('the wiki')).toBe('the wiki')
  })
})
