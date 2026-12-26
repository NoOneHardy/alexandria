import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaProposalsComponent} from './idea-proposals.component'

const REWRITE = buildProposal({id: 'proposal-1'})
const MERGE = buildMergeProposal({id: 'proposal-2'})

describe('IdeaProposalsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ideaFormsProviders, provideRouter([])]
    })
  })

  it.each<{
    shown: string
    proposals: Proposal[]
    graduated: boolean
    asks: boolean
  }>([
    {shown: 'nothing', proposals: [], graduated: false, asks: false},
    {shown: 'a rewrite', proposals: [REWRITE], graduated: false, asks: true},
    {
      shown: 'a rewrite in one line',
      proposals: [REWRITE],
      graduated: true,
      asks: false
    },
    {shown: 'a Merge', proposals: [MERGE], graduated: false, asks: true}
  ])(
    'asks for a decision while $shown is shown: $asks',
    ({proposals, graduated, asks}) => {
      const fixture = TestBed.createComponent(IdeaProposalsComponent)
      const decide = () => Promise.resolve('saved' as const)
      const inputs = {
        proposals,
        graduated,
        ideaId: 'idea-1',
        readOnly: false,
        overtakenProposals: [],
        coreStatement: 'A kettle',
        approveProposal: decide,
        rejectProposal: () => Promise.resolve(true),
        useWrittenText: () => Promise.resolve()
      }
      for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value)
      }
      TestBed.tick()

      expect(fixture.componentInstance.asksForDecision()).toBe(asks)
    }
  )
})
