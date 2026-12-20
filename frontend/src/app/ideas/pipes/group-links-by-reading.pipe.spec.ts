import {describe, expect, it} from 'vitest'
import {buildLink} from '../testing/build-link'
import {GroupLinksByReadingPipe} from './group-links-by-reading.pipe'

describe('GroupLinksByReadingPipe', () => {
  const pipe = new GroupLinksByReadingPipe()

  it('groups Links by how they read, leaving out empty groups', () => {
    const conflict = buildLink({id: 'conflict', reading: 'conflicts-with'})
    const firstBase = buildLink({id: 'first-base', reading: 'builds-on'})
    const extension = buildLink({id: 'extension', reading: 'built-on-by'})
    const secondBase = buildLink({id: 'second-base', reading: 'builds-on'})

    expect(
      pipe.transform([conflict, firstBase, extension, secondBase])
    ).toEqual([
      {
        reading: 'builds-on',
        label: 'Builds On',
        links: [firstBase, secondBase]
      },
      {reading: 'built-on-by', label: 'Built On By', links: [extension]},
      {reading: 'conflicts-with', label: 'Conflicts With', links: [conflict]}
    ])
  })

  it('makes no groups without Links', () => {
    expect(pipe.transform([])).toEqual([])
  })
})
