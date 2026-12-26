import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {StaleProposal} from '../../models/stale-proposal'
import {MergeConfirmationComponent} from './merge-confirmation.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Kettle'})
const TEAPOT = buildIdea({id: 'teapot', title: 'Teapot'})
const KETTLE_REWRITE = buildProposal({
  id: 'rewrite',
  ideaId: KETTLE.id,
  ideaTitle: KETTLE.title
})

describe('MergeConfirmationComponent', () => {
  let confirmation: MergeConfirmationComponent
  let staleProposals: Signal<StaleProposal[]>
  let http: HttpTestingController

  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    const fixture = TestBed.createComponent(MergeConfirmationComponent)
    confirmation = fixture.componentInstance
    ;({staleProposals} = confirmation as unknown as {
      staleProposals: Signal<StaleProposal[]>
    })
    TestBed.tick()
  })

  async function ask(
    proposals: Proposal[] | null
  ): Promise<{confirming: Promise<boolean>}> {
    const confirming = confirmation.confirm(
      [KETTLE, TEAPOT],
      'Tea set',
      'Merge for good'
    )
    flushResponse(
      http.expectOne('/api/proposals?state=open'),
      proposals,
      proposals === null ? 500 : 200
    )
    await settle()
    return {confirming}
  }

  it('names the Proposals that turn stale', async () => {
    const {confirming} = await ask([
      KETTLE_REWRITE,
      buildProposal({id: 'elsewhere', ideaId: 'shop'})
    ])

    expect(staleProposals()).toEqual([
      {
        id: 'rewrite',
        text: 'New Core Statement for “Kettle”',
        agentName: 'Claude'
      }
    ])
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    expect(await confirming).toBe(false)
  })

  it('still asks when the Proposals can not be read', async () => {
    const {confirming} = await ask(null)

    expect(staleProposals()).toEqual([])
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    expect(await confirming).toBe(true)
  })
})
