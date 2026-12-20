import type {Link} from '@alexandria/common/link-schema'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import type {LinkDraft} from '../models/link-draft'
import {buildLink} from '../testing/build-link'
import {validateLink} from './validate-link'

const TEAPOT = {id: 'teapot', title: 'Self-warming teapot'}

function listLinkErrors(draft: LinkDraft, links: Link[] = []) {
  return listErrorMessages(draft, (link) => {
    validateLink(link, {
      readLinks: () => links,
      readLinkableIdeas: () => [TEAPOT]
    })
  })
}

describe('validateLink', () => {
  it('refuses no choice of Idea', () => {
    expect(listLinkErrors({type: 'builds-on', linkedIdeaId: null})).toEqual([
      'Choose an Idea to link.'
    ])
  })

  it('refuses an Idea that is no longer there', () => {
    expect(
      listLinkErrors({type: 'builds-on', linkedIdeaId: 'deleted-idea'})
    ).toEqual(['This Idea can no longer be linked. Choose another.'])
  })

  it.each(['builds-on', 'alternative-to', 'conflicts-with'] as const)(
    'refuses a %s Link that exists already',
    (type) => {
      expect(
        listLinkErrors({type, linkedIdeaId: TEAPOT.id}, [
          buildLink({id: 'link-1', relationship: type, linkedIdea: TEAPOT})
        ])
      ).toEqual(['This Idea already has this Link.'])
    }
  )

  it('accepts another type of Link to a linked Idea, and Builds On the other way round', () => {
    expect(
      listLinkErrors({type: 'builds-on', linkedIdeaId: TEAPOT.id}, [
        buildLink({
          id: 'link-1',
          relationship: 'conflicts-with',
          linkedIdea: TEAPOT
        }),
        buildLink({
          id: 'link-2',
          relationship: 'built-on-by',
          linkedIdea: TEAPOT
        })
      ])
    ).toEqual([])
  })
})
