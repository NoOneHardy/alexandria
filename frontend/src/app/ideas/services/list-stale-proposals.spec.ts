import {describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../shared/testing/build-proposal'
import {listStaleProposals} from './list-stale-proposals'

describe('listStaleProposals', () => {
  it('names each open Proposal that concerns one of the merged Ideas', () => {
    expect(
      listStaleProposals(
        ['idea-1', 'idea-3'],
        [
          buildProposal({
            id: 'rewrite',
            ideaId: 'idea-1',
            ideaTitle: 'Kettle',
            agentName: 'Claude'
          }),
          buildMergeProposal({
            id: 'merge',
            originals: [
              {id: 'idea-2', title: 'Teapot'},
              {id: 'idea-3', title: 'Cup'}
            ],
            title: 'Tea set',
            agentName: 'Research Agent'
          })
        ]
      )
    ).toEqual([
      {
        id: 'rewrite',
        text: 'New Core Statement for “Kettle”',
        agentName: 'Claude'
      },
      {id: 'merge', text: 'Merge into “Tea set”', agentName: 'Research Agent'}
    ])
  })

  it('leaves out Proposals about other Ideas and about deleted ones', () => {
    expect(
      listStaleProposals(
        ['idea-9'],
        [
          buildProposal({id: 'rewrite', ideaId: null}),
          buildMergeProposal({
            id: 'merge',
            originals: [
              {id: null, title: 'Deleted'},
              {id: 'idea-2', title: 'Teapot'}
            ]
          })
        ]
      )
    ).toEqual([])
  })
})
