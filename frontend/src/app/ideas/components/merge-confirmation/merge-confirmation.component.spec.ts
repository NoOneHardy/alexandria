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
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {StaleProposal} from '../../models/stale-proposal'
import {MergeEditsService} from '../../services/merge-edits.service'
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
    proposals: Proposal[] | null,
    approvedId?: string
  ): Promise<{confirming: Promise<boolean>}> {
    const confirming = confirmation.confirm(
      [KETTLE, TEAPOT],
      'Tea set',
      'Merge for good',
      approvedId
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
        agentName: 'Claude',
        hasUnfinishedEdit: false
      }
    ])
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    expect(await confirming).toBe(false)
  })

  it('leaves out the Proposal that is approved and marks one with an unfinished edit', async () => {
    const originals = [{id: KETTLE.id, title: KETTLE.title}]
    const approved = buildMergeProposal({id: 'approved', originals})
    const edited = buildMergeProposal({id: 'edited', originals, title: 'Tray'})
    TestBed.inject(MergeEditsService).keep(edited, {
      title: 'My tray',
      coreStatement: edited.coreStatement
    })

    const {confirming} = await ask([approved, edited], approved.id)

    expect(staleProposals()).toEqual([
      {
        id: 'edited',
        text: 'Merge into “Tray”',
        agentName: 'Claude',
        hasUnfinishedEdit: true
      }
    ])
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    await confirming
  })

  it('asks nothing once the session has ended', async () => {
    localStorage.setItem('alexandria-logged-in', 'true')

    const {confirming} = await ask(null)

    expect(await confirming).toBe(false)
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
  })

  it('still asks when the Proposals can not be read', async () => {
    const {confirming} = await ask(null)

    expect(staleProposals()).toEqual([])
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    expect(await confirming).toBe(true)
  })
})
