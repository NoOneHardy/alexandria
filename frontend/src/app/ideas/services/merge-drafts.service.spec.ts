import {TestBed} from '@angular/core/testing'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {MergeDraftsService} from './merge-drafts.service'

const KETTLE = {id: 'kettle', title: 'Kettle'}
const TEAPOT = {id: 'teapot', title: 'Teapot'}
const TEA_SET: MergeIdeasDraft = {
  ideas: [KETTLE, TEAPOT],
  title: 'Tea set',
  coreStatement: '',
  ideaType: null
}

describe('MergeDraftsService', () => {
  let drafts: MergeDraftsService

  beforeEach(() => {
    sessionStorage.clear()
    drafts = TestBed.inject(MergeDraftsService)
  })

  it('keeps an unfinished Merge under the Idea it started from', () => {
    drafts.keep('kettle', TEA_SET)

    expect(drafts.read('kettle')).toEqual(TEA_SET)
    expect(drafts.read('teapot')).toBeNull()
  })

  it('finds an unfinished Merge from every Idea in it', () => {
    drafts.keep('kettle', TEA_SET)
    TestBed.inject(DraftService).keep('teapot:title', 'Teapot')

    expect(drafts.listWith('teapot')).toEqual([
      {startIdeaId: 'kettle', draft: TEA_SET}
    ])
    expect(drafts.listWith('cup')).toEqual([])
  })

  it('keeps nothing of a Merge that was only opened', () => {
    drafts.keep('kettle', TEA_SET)
    drafts.keep('kettle', {
      ideas: [KETTLE],
      title: ' ',
      coreStatement: '',
      ideaType: null
    })

    expect(drafts.read('kettle')).toBeNull()
  })

  it.each([
    {change: {ideas: [KETTLE, TEAPOT]}},
    {change: {title: 'Tea set'}},
    {change: {coreStatement: 'Stays warm'}},
    {change: {ideaType: 'business' as const}}
  ])('keeps a Merge in which only this was done: $change', ({change}) => {
    const draft: MergeIdeasDraft = {
      ideas: [KETTLE],
      title: '',
      coreStatement: '',
      ideaType: null,
      ...change
    }

    drafts.keep('kettle', draft)

    expect(drafts.read('kettle')).toEqual(draft)
  })

  it('forgets a discarded Merge', () => {
    drafts.keep('kettle', TEA_SET)
    drafts.discard('kettle')

    expect(drafts.listWith('kettle')).toEqual([])
  })

  it('ignores a draft that an earlier version of the app kept in another way', () => {
    TestBed.inject(DraftService).keep('merge:kettle', '{"title":"Tea set"}')

    expect(drafts.read('kettle')).toBeNull()
  })
})
