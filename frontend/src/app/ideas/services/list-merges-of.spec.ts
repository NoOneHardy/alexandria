import {describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../testing/build-merge-proposal'
import {buildProposal} from '../testing/build-proposal'
import {listMergesOf} from './list-merges-of'

describe('listMergesOf', () => {
  it('finds the proposed Merges the Idea is part of, and nothing else', () => {
    const merge = buildMergeProposal({
      id: 'merge',
      originals: [
        {id: 'teapot', title: 'Teapot'},
        {id: 'kettle', title: 'Kettle'}
      ]
    })
    const otherMerge = buildMergeProposal({
      id: 'other',
      originals: [
        {id: 'teapot', title: 'Teapot'},
        {id: null, title: 'Kettle'}
      ]
    })

    expect(
      listMergesOf('kettle', [
        otherMerge,
        buildProposal({id: 'rewrite', ideaId: 'kettle'}),
        merge
      ])
    ).toEqual([merge])
  })
})
