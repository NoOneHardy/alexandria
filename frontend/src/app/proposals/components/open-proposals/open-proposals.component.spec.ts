import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {ListedProposal} from '../../models/listed-proposal'
import {OpenProposalsComponent} from './open-proposals.component'

const KETTLE = buildIdea({id: 'kettle'})
const PROPOSAL = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})

interface OpenProposals {
  state: Signal<string>
  proposals: Signal<ListedProposal[]>
  retry: () => Promise<void>
}

describe('OpenProposalsComponent', () => {
  let page: OpenProposals
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    page = TestBed.createComponent(OpenProposalsComponent)
      .componentInstance as unknown as OpenProposals
    http = TestBed.inject(HttpTestingController)
  })

  async function answerLoad(
    ideasStatus: number,
    proposalsStatus: number
  ): Promise<void> {
    flushResponse(http.expectOne('/api/ideas'), [KETTLE], ideasStatus)
    flushResponse(
      http.expectOne('/api/proposals?state=open'),
      [PROPOSAL],
      proposalsStatus
    )
    await settle()
  }

  it('lists the open Proposals once they and the Ideas are read', async () => {
    expect(page.state()).toBe('loading')

    await answerLoad(200, 200)

    expect(page.state()).toBe('loaded')
    expect(page.proposals()).toMatchObject([
      {id: PROPOSAL.id, drawnIdeas: [KETTLE]}
    ])
  })

  it('keeps only what the newest load answered', async () => {
    const lateIdeas = http.expectOne('/api/ideas')
    const lateProposals = http.expectOne('/api/proposals?state=open')
    const retrying = page.retry()
    await answerLoad(200, 200)
    await retrying

    flushResponse(lateIdeas, null, 500)
    flushResponse(lateProposals, null, 500)
    await settle()

    expect(page.state()).toBe('loaded')
  })

  it.each([
    {ideasStatus: 500, proposalsStatus: 500, state: 'not-loaded'},
    {ideasStatus: 500, proposalsStatus: 200, state: 'not-loaded'},
    {ideasStatus: 200, proposalsStatus: 500, state: 'proposals-not-loaded'}
  ])(
    'is $state when the Ideas answer $ideasStatus and the Proposals $proposalsStatus, until another try works',
    async ({ideasStatus, proposalsStatus, state}) => {
      await answerLoad(ideasStatus, proposalsStatus)
      expect(page.state()).toBe(state)

      const retrying = page.retry()
      expect(page.state()).toBe('loading')
      await answerLoad(200, 200)
      await retrying
      expect(page.state()).toBe('loaded')
    }
  )
})
