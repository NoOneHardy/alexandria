import {describe, expect, it} from 'vitest'
import {buildLink} from '../testing/build-link'
import {GroupLinksByRelationshipPipe} from './group-links-by-relationship.pipe'

describe('GroupLinksByRelationshipPipe', () => {
  const pipe = new GroupLinksByRelationshipPipe()

  it('groups Links by Relationship, leaving out empty groups', () => {
    const conflict = buildLink({id: 'conflict', relationship: 'conflicts-with'})
    const firstBase = buildLink({id: 'first-base', relationship: 'builds-on'})
    const extension = buildLink({id: 'extension', relationship: 'built-on-by'})
    const secondBase = buildLink({id: 'second-base', relationship: 'builds-on'})

    expect(
      pipe.transform([conflict, firstBase, extension, secondBase])
    ).toEqual([
      {
        relationship: 'builds-on',
        label: 'Builds On',
        links: [firstBase, secondBase]
      },
      {relationship: 'built-on-by', label: 'Built On By', links: [extension]},
      {
        relationship: 'conflicts-with',
        label: 'Conflicts With',
        links: [conflict]
      }
    ])
  })

  it('makes no groups without Links', () => {
    expect(pipe.transform([])).toEqual([])
  })
})
