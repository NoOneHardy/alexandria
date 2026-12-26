import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../shared/testing/build-proposal'
import {listProposals} from './list-proposals'

const IDEAS = ['kettle', 'teapot', 'cup', 'tray'].map((id) =>
  buildIdea({id, title: id})
)
const REWRITE = buildProposal({
  id: 'rewrite',
  ideaId: 'cup',
  ideaTitle: 'cup',
  coreStatement: 'A cup that stays warm',
  createdAt: '2026-12-14T09:30:00.000Z'
})
const MERGE = buildMergeProposal({
  id: 'merge',
  title: 'Tea set',
  originals: IDEAS.map(({id, title}) => ({id, title})),
  createdAt: '2026-12-15T09:30:00.000Z'
})

describe('listProposals', () => {
  it('lists the newest first, each with what it proposes and where it is decided', () => {
    expect(listProposals([REWRITE, MERGE], IDEAS)).toMatchObject([
      {
        id: 'merge',
        title: 'Merge into “Tea set”',
        detail: 'kettle, teapot and 2 more',
        address: ['/ideas/merge-proposals', 'merge'],
        isMerge: true
      },
      {
        id: 'rewrite',
        title: 'New Core Statement for “cup”',
        detail: 'A cup that stays warm',
        address: ['/ideas', 'cup'],
        isMerge: false
      }
    ])
  })

  it('draws up to three Ideas and counts the others', () => {
    const [merge, rewrite] = listProposals([REWRITE, MERGE], IDEAS)

    expect(merge?.drawnIdeas).toEqual(IDEAS.slice(0, 3))
    expect(merge?.furtherIdeaCount).toBe(1)
    expect(rewrite?.drawnIdeas).toEqual([IDEAS[2]])
    expect(rewrite?.furtherIdeaCount).toBe(0)
  })
})
