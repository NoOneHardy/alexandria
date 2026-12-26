import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProposal} from '../testing/build-proposal'
import {flushResponse} from '../testing/flush-response'
import {settle} from '../testing/settle'
import type {ProblemStreet} from '../models/problem-street'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'
import {buildProblem} from '../testing/build-problem'
import {buildStreetIdea} from '../testing/build-street-idea'
import {ProblemStreetsService} from './problem-streets.service'

const TEA_PROBLEM = buildProblem({id: 'tea', title: 'Cold tea'})
const LAMP_PROBLEM = buildProblem({id: 'lamp', title: 'Bright lamp'})
const LINKED_TEA = {id: 'tea', title: 'Cold tea', statement: 'Tea goes cold'}
const LINKED_LAMP = {
  id: 'lamp',
  title: 'Bright lamp',
  statement: 'The lamp is too bright'
}

describe('ProblemStreetsService', () => {
  let service: ProblemStreetsService
  let http: HttpTestingController

  const listStreets = async (
    problems: Problem[],
    ideas: StreetIdea[],
    proposals: Proposal[] | null = []
  ): Promise<ProblemStreet[]> => {
    const listing = service.list()
    flushResponse(http.expectOne('/api/problems'), problems)
    flushResponse(http.expectOne('/api/ideas'), ideas)
    flushResponse(
      http.expectOne('/api/proposals?state=open'),
      proposals,
      proposals === null ? 500 : 200
    )
    await settle()
    return listing
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    service = TestBed.inject(ProblemStreetsService)
    http = TestBed.inject(HttpTestingController)
  })

  it('orders the Problems by Title, whatever their case and accents', async () => {
    const streets = await listStreets(
      [
        TEA_PROBLEM,
        buildProblem({id: 'eclair', title: 'Éclairs go stale'}),
        buildProblem({id: 'attic', title: 'attic is damp'}),
        LAMP_PROBLEM
      ],
      []
    )

    expect(streets.map(({problem}) => problem.title)).toEqual([
      'attic is damp',
      'Bright lamp',
      'Cold tea',
      'Éclairs go stale'
    ])
  })

  it('says why an Idea on a street needs the person', async () => {
    const kettle = buildStreetIdea({id: 'kettle', problems: [LINKED_TEA]})
    const cup = buildStreetIdea({
      id: 'cup',
      problems: [LINKED_TEA],
      missingRequirements: []
    })
    const proposal = buildProposal({id: 'rewrite', ideaId: 'cup'})

    const [street] = await listStreets([TEA_PROBLEM], [kettle, cup], [proposal])
    expect([...(street?.needs ?? [])]).toEqual([
      ['cup', {kind: 'core-statement', proposal}]
    ])

    const [withoutProposals] = await listStreets(
      [TEA_PROBLEM],
      [kettle, cup],
      null
    )
    expect([...(withoutProposals?.needs ?? [])]).toEqual([
      ['cup', {kind: 'move', nextStage: 'explored'}]
    ])
  })

  it('gives each Problem the Ideas linked to it', async () => {
    const kettle = buildStreetIdea({id: 'kettle', problems: [LINKED_TEA]})
    const dimmer = buildStreetIdea({
      id: 'dimmer',
      problems: [LINKED_LAMP, LINKED_TEA]
    })
    const unlinked = buildStreetIdea({id: 'unlinked'})

    const streets = await listStreets(
      [TEA_PROBLEM, LAMP_PROBLEM],
      [kettle, dimmer, unlinked]
    )

    expect(streets).toEqual([
      {
        problem: LAMP_PROBLEM,
        ideas: [dimmer],
        needs: new Map(),
        mergedOriginals: []
      },
      {
        problem: TEA_PROBLEM,
        ideas: [dimmer, kettle],
        needs: new Map(),
        mergedOriginals: []
      }
    ])
  })

  it('puts the furthest Idea first, Ideas outside the Lifecycle and Shelved ones last, and orders a stage by Title', async () => {
    const linked = {problems: [LINKED_TEA]}
    const ideas = [
      buildStreetIdea({id: 'shelved', stage: 'shelved', ...linked}),
      buildStreetIdea({id: 'other', stage: null, ideaType: 'other', ...linked}),
      buildStreetIdea({
        id: 'spark-b',
        title: 'Thermos',
        stage: 'spark',
        ...linked
      }),
      buildStreetIdea({
        id: 'spark-a',
        title: 'Cosy',
        stage: 'spark',
        ...linked
      }),
      buildStreetIdea({id: 'explored', stage: 'explored', ...linked}),
      buildStreetIdea({id: 'shaped', stage: 'shaped', ...linked}),
      buildStreetIdea({id: 'ready', stage: 'ready', ...linked}),
      buildStreetIdea({id: 'graduated', stage: 'graduated', ...linked})
    ]

    const [street] = await listStreets([TEA_PROBLEM], ideas)

    expect(street?.ideas.map((idea) => idea.id)).toEqual([
      'graduated',
      'ready',
      'shaped',
      'explored',
      'spark-a',
      'spark-b',
      'other',
      'shelved'
    ])
  })

  it('keeps merged originals apart from the Ideas of a Problem', async () => {
    const kettle = buildStreetIdea({id: 'kettle', problems: [LINKED_TEA]})
    const cosy = buildStreetIdea({
      id: 'cosy',
      stage: 'ready',
      mergedIntoTitle: 'Kettle',
      problems: [LINKED_TEA]
    })

    const [street] = await listStreets([TEA_PROBLEM], [cosy, kettle])

    expect(street).toEqual({
      problem: TEA_PROBLEM,
      ideas: [kettle],
      needs: new Map(),
      mergedOriginals: [cosy]
    })
  })

  it('fails when the Ideas can’t be loaded', async () => {
    const listing = service.list()
    flushResponse(http.expectOne('/api/problems'), [TEA_PROBLEM])
    flushResponse(http.expectOne('/api/ideas'), null, 500)

    await expect(listing).rejects.toThrow()
  })
})
