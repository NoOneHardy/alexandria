import {TestBed} from '@angular/core/testing'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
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
      {mergeId: 'kettle', draft: TEA_SET}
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

  describe('a Merge started from a Proposal', () => {
    const PROPOSAL = buildMergeProposal({id: 'proposal-1'})
    const IDEAS = [buildIdea(KETTLE), buildIdea(TEAPOT)]
    const COPY: MergeIdeasDraft = {
      ideas: [KETTLE, TEAPOT],
      title: PROPOSAL.title,
      coreStatement: PROPOSAL.coreStatement,
      ideaType: 'business'
    }

    it('copies the Proposal, with what was edited', () => {
      const edited = {title: 'Mine', coreStatement: 'My own words'}

      const {mergeId, replaced} = drafts.startFromProposal(
        PROPOSAL,
        IDEAS,
        edited
      )

      expect(replaced).toBeNull()
      expect(drafts.listWith('teapot')).toEqual([
        {mergeId, draft: {...COPY, ...edited}}
      ])
    })

    it('goes on as it was left while nothing is edited on the Proposal', () => {
      const {mergeId} = drafts.startFromProposal(PROPOSAL, IDEAS, null)
      const left = {...COPY, ideas: [KETTLE], title: 'By hand'}
      drafts.keep(mergeId, left)

      const again = drafts.startFromProposal(PROPOSAL, IDEAS, null)

      expect(again).toEqual({mergeId, replaced: null})
      expect(drafts.read(mergeId)).toEqual(left)
    })

    it('takes over later edits and brings the replaced texts back', () => {
      const {mergeId} = drafts.startFromProposal(PROPOSAL, IDEAS, null)
      const edited = {title: 'Mine', coreStatement: 'My own words'}
      const restored: string[] = []
      drafts.restored.subscribe((id) => restored.push(id))

      const {replaced} = drafts.startFromProposal(PROPOSAL, IDEAS, edited)

      expect(replaced).toEqual(COPY)
      expect(drafts.read(mergeId)).toEqual({...COPY, ...edited})
      drafts.restore(mergeId, COPY)
      expect(drafts.read(mergeId)).toEqual(COPY)
      expect(restored).toEqual([mergeId])
    })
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
