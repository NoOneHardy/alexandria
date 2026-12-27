import type {Proposal} from '@alexandria/common/proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildProposal} from '../testing/build-proposal'
import {createOpenProposalsLoader} from './create-open-proposals-loader'

const REWORDING = buildProposal({id: 'rewording'})

describe('createOpenProposalsLoader', () => {
  it('keeps the answer of the newest load', async () => {
    const answers: ((proposals: Proposal[]) => void)[] = []
    const loader = createOpenProposalsLoader({
      listOpen: () => new Promise((resolve) => answers.push(resolve))
    })
    const first = loader.load()
    const second = loader.load()

    answers[1]?.([REWORDING])
    await second
    answers[0]?.([])
    await first

    expect(loader.openProposals()).toEqual([REWORDING])
    expect(loader.loading()).toBe(false)
  })

  it('forgets the Proposals it knew when a load fails', async () => {
    let answer: () => Promise<Proposal[]> = () => Promise.resolve([REWORDING])
    const loader = createOpenProposalsLoader({listOpen: () => answer()})
    expect(await loader.load()).toBe(true)

    answer = () => Promise.reject(new Error('offline'))

    expect(await loader.load()).toBe(false)
    expect(loader.openProposals()).toEqual([])
    expect(loader.loadFailed()).toBe(true)
  })
})
