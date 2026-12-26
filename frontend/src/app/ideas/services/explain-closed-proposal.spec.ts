import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {explainClosedProposal} from './explain-closed-proposal'

const KETTLE = buildIdea({id: 'kettle', title: 'Kettle'})
const TEAPOT = buildIdea({id: 'teapot', title: 'Teapot'})
const TRAY = buildIdea({id: 'tray', title: 'Tray'})
const STALE = buildMergeProposal({
  id: 'proposal-1',
  state: 'stale',
  title: 'Tea set',
  originals: [KETTLE, TEAPOT, TRAY].map(({id, title}) => ({id, title}))
})
const ACCOUNT = {id: 'account-1'}

describe('explainClosedProposal', () => {
  it.each<{decision: Partial<MergeProposal>; reason: string}>([
    {
      decision: {
        state: 'approved',
        approvedTitle: 'Tea things',
        decidingAccountId: 'account-1'
      },
      reason: 'You approved it. The new Idea is “Tea things”.'
    },
    {
      decision: {
        state: 'approved',
        approvedTitle: 'Tea set',
        decidingAccountId: 'account-2',
        decidingAccountName: 'Grace Hopper'
      },
      reason: 'Grace Hopper approved it. The new Idea is “Tea set”.'
    },
    {
      decision: {state: 'rejected', decidingAccountId: 'account-1'},
      reason: 'You rejected it.'
    }
  ])('says who decided it: $reason', ({decision, reason}) => {
    expect(
      explainClosedProposal({...STALE, ...decision}, [KETTLE], ACCOUNT)
    ).toBe(reason)
  })

  it.each<{ideas: Idea[]; reason: string}>([
    {
      ideas: [
        {...KETTLE, mergedIntoTitle: 'Tea set'},
        {...TEAPOT, mergedIntoTitle: 'Tea set'},
        TRAY
      ],
      reason: '“Kettle” and “Teapot” went into “Tea set”.'
    },
    {ideas: [KETTLE, TRAY], reason: '“Teapot” was deleted.'},
    {ideas: [KETTLE], reason: '“Teapot” and “Tray” were deleted.'},
    {
      ideas: [KETTLE, {...TEAPOT, stage: 'graduated'}, TRAY],
      reason: '“Teapot” has Graduated.'
    },
    {
      ideas: [
        {...KETTLE, mergedIntoTitle: 'Cup'},
        {...TEAPOT, stage: null},
        TRAY
      ],
      reason: '“Kettle” went into “Cup”. “Teapot” is now of type Other.'
    },
    {
      ideas: [KETTLE, TEAPOT, TRAY],
      reason:
        'One of its Ideas was changed so that it can no longer be merged. Nothing was merged.'
    }
  ])('says what made it stale: $reason', ({ideas, reason}) => {
    expect(explainClosedProposal(STALE, ideas, ACCOUNT)).toBe(reason)
  })
})
