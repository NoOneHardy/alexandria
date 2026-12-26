import {describe, expect, it} from 'vitest'
import {buildMergeAddress} from './build-merge-address'
import {buildProposalMergeId} from './build-proposal-merge-id'

describe('buildMergeAddress', () => {
  it('leads to the Merge of an Idea', () => {
    expect(buildMergeAddress('kettle')).toEqual(['/ideas', 'kettle', 'merge'])
  })

  it('leads to the Merge by hand that started from a Proposal', () => {
    expect(buildMergeAddress(buildProposalMergeId('tea-set'))).toEqual([
      '/ideas/merge-proposals',
      'tea-set',
      'by-hand'
    ])
  })
})
