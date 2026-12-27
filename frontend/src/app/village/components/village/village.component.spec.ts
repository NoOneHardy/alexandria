import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {afterEach, describe, expect, it, vi} from 'vitest'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {IdeasService} from '../../../shared/services/ideas.service'
import {DAY_MS} from '../../../shared/services/day-ms'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {VillageState} from '../../models/village-state'
import {VillageVisitService} from '../../services/village-visit.service'
import {buildTestBuilding} from '../../testing/build-test-building'
import {buildTestPlan} from '../../testing/build-test-plan'
import {VillageComponent} from './village.component'

const COLD_TEA: Neighbourhood = {
  problemId: 'cold-tea',
  title: 'Tea gets cold',
  position: {x: 0, z: 0}
}
const KETTLE_BUILDING = {
  ...buildTestBuilding('kettle', 'hut', 0, 0),
  homeProblemId: COLD_TEA.problemId
}
const TEAPOT_BUILDING = buildTestBuilding('teapot', 'brick', 3, 0)
const PLAN = buildTestPlan({
  neighbourhoods: [COLD_TEA],
  buildings: [KETTLE_BUILDING, TEAPOT_BUILDING]
})
const KETTLE = buildIdea({id: 'kettle', missingRequirements: ['problem']})
const TEAPOT = buildIdea({id: 'teapot'})

function buildRefutedIdea(id: string, daysAgo: number): Idea {
  return buildIdea({
    id,
    missingRequirements: ['problem'],
    assumptions: [
      {id: 'warm', text: 'Tea stays warm', state: 'refuted', note: null}
    ],
    contributions: [
      buildContribution({
        kind: 'assumption-state-changed',
        body: 'refuted',
        assumptionId: 'warm',
        createdAt: new Date(Date.now() - daysAgo * DAY_MS).toISOString()
      })
    ]
  })
}

interface Village {
  state: Signal<VillageState>
  plan: Signal<VillagePlan | undefined>
  needs: Signal<ReadonlyMap<string, IdeaNeed>>
  selected: Signal<
    | {
        idea: Idea
        neighbourhood: Neighbourhood | undefined
        need: IdeaNeed | undefined
      }
    | undefined
  >
  goneTitle: Signal<string | null>
  proposals: {loadFailed: Signal<boolean>}
  load: () => Promise<void>
  retryProposals: () => Promise<void>
  select: (building: Building) => void
  closeCard: () => void
  closeCardOnEscape: (event: Event) => void
}

interface Answers {
  plan?: VillagePlan | null
  ideas?: Idea[] | null
  proposals?: Proposal[] | null
}

describe('VillageComponent', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function openVillage(webGl: object | null = {getExtension: () => null}) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      webGl as WebGL2RenderingContext | null
    )
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    const fixture = TestBed.createComponent(VillageComponent)
    return {
      village: fixture.componentInstance as unknown as Village,
      http: TestBed.inject(HttpTestingController)
    }
  }

  // Answers everything that is being read, null with a failure.
  async function answer(
    http: HttpTestingController,
    {plan = PLAN, ideas = [KETTLE, TEAPOT], proposals = []}: Answers = {}
  ): Promise<void> {
    const answers = [
      ['/api/village', plan],
      ['/api/ideas', ideas],
      ['/api/proposals', proposals]
    ] as const
    for (const [address, body] of answers) {
      for (const request of http.match(({url}) => url === address)) {
        flushResponse(request, body, body === null ? 503 : 200)
      }
    }
    await settle()
  }

  async function openLoadedVillage(answers?: Answers) {
    const opened = openVillage()
    await answer(opened.http, answers)
    return opened
  }

  it('is loading until the Village and its Ideas arrive', async () => {
    const {village, http} = openVillage()

    expect(village.state()).toBe('loading')

    await answer(http)

    expect(village.state()).toBe('loaded')
    expect(village.plan()).toEqual(PLAN)
  })

  it('is at first use while no Building stands', async () => {
    const {village} = await openLoadedVillage({plan: buildTestPlan()})

    expect(village.state()).toBe('first-use')
  })

  it.each([
    ['the Village', {plan: null}],
    ['the Ideas', {ideas: null}]
  ])(
    'is not loaded when %s can’t be read, and loads again on request',
    async (_what, failure) => {
      const {village, http} = await openLoadedVillage(failure)

      expect(village.state()).toBe('not-loaded')

      const loading = village.load()

      expect(village.state()).toBe('loading')

      await answer(http)
      await loading

      expect(village.state()).toBe('loaded')
    }
  )

  it('says that 3D graphics are missing without WebGL, and loads nothing', () => {
    const {village, http} = openVillage(null)

    expect(village.state()).toBe('no-3d-graphics')
    http.expectNone('/api/village')
  })

  it.each([
    ['the empty Village', buildTestPlan(), [], 'first-use'],
    [
      'a Village with Buildings',
      buildTestPlan({buildings: [TEAPOT_BUILDING]}),
      [TEAPOT],
      'loaded'
    ]
  ] as const)(
    'shows an Idea once it is captured over %s',
    async (_village, plan, ideas, state) => {
      const {village, http} = await openLoadedVillage({plan, ideas: [...ideas]})
      TestBed.tick()
      expect(village.state()).toBe(state)
      http.expectNone('/api/village')

      TestBed.inject(IdeasService).acknowledgeCapture('kettle')
      TestBed.tick()
      expect(village.state()).toBe(state)
      await answer(http)

      expect(village.plan()).toEqual(PLAN)
    }
  )

  it('shows a Building only once its Idea is known', async () => {
    const {village} = await openLoadedVillage({ideas: [TEAPOT]})

    expect(village.plan()?.buildings).toEqual([TEAPOT_BUILDING])
  })

  it('keeps the answer of the newest load', async () => {
    const {village, http} = openVillage()
    const [first] = http.match('/api/village')
    void village.load()
    const [second] = http.match('/api/village')
    if (first === undefined || second === undefined) {
      throw new Error('The Village was not read twice')
    }

    flushResponse(second, PLAN)
    await answer(http)
    flushResponse(first, null, 503)
    await settle()

    expect(village.state()).toBe('loaded')
  })

  it('names the Idea of the pressed Building, its Problem and why it needs the person', async () => {
    const proposal = buildProposal({id: 'rewording', ideaId: 'kettle'})
    const {village} = await openLoadedVillage({proposals: [proposal]})
    expect(village.selected()).toBeUndefined()

    village.select(KETTLE_BUILDING)

    expect(village.selected()).toEqual({
      idea: KETTLE,
      neighbourhood: COLD_TEA,
      need: {kind: 'core-statement', proposal}
    })

    village.closeCard()

    expect(village.selected()).toBeUndefined()
  })

  it('has no Problem to name for a Building in the Brickyard', async () => {
    const {village} = await openLoadedVillage()

    village.select(TEAPOT_BUILDING)

    expect(village.selected()).toMatchObject({
      idea: TEAPOT,
      neighbourhood: undefined
    })
  })

  it('still marks the other Ideas when only the Proposals fail, and tries again', async () => {
    const {village, http} = await openLoadedVillage({proposals: null})

    expect(village.state()).toBe('loaded')
    expect(village.proposals.loadFailed()).toBe(true)
    expect([...village.needs().keys()]).toEqual(['teapot'])

    const retrying = village.retryProposals()
    await answer(http, {
      proposals: [buildProposal({id: 'rewording', ideaId: 'kettle'})]
    })
    await retrying

    expect(village.proposals.loadFailed()).toBe(false)
    expect([...village.needs().keys()]).toEqual(['kettle', 'teapot'])
  })

  it('stands already while the Proposals are still being read', async () => {
    const {village, http} = openVillage()

    flushResponse(http.expectOne('/api/village'), PLAN)
    flushResponse(http.expectOne('/api/ideas'), [KETTLE, TEAPOT])
    await settle()

    expect(village.state()).toBe('loaded')
    expect(village.proposals.loadFailed()).toBe(false)
  })

  it('marks an Idea for a Refuted Assumption only for 14 days', async () => {
    const {village} = await openLoadedVillage({
      ideas: [buildRefutedIdea('kettle', 13), buildRefutedIdea('teapot', 15)]
    })

    expect([...village.needs()]).toEqual([['kettle', {kind: 'refuted'}]])
  })

  it('keeps the selection for the next visit', async () => {
    const {village, http} = await openLoadedVillage()
    village.select(KETTLE_BUILDING)

    const next = TestBed.createComponent(VillageComponent)
      .componentInstance as unknown as Village
    await answer(http)

    expect(next.selected()?.idea).toEqual(KETTLE)
    expect(next.goneTitle()).toBeNull()
  })

  it('closes the card and says so when the selected Idea was deleted', async () => {
    const {village, http} = await openLoadedVillage()
    village.select(KETTLE_BUILDING)

    const loading = village.load()
    await answer(http, {
      plan: {...PLAN, buildings: [TEAPOT_BUILDING]},
      ideas: [TEAPOT]
    })
    await loading

    expect(village.selected()).toBeUndefined()
    expect(TestBed.inject(VillageVisitService).selected()).toBeNull()
    expect(village.goneTitle()).toBe(KETTLE_BUILDING.title)

    village.select(TEAPOT_BUILDING)

    expect(village.goneTitle()).toBeNull()
  })

  it('only closes the card of an Idea that was merged', async () => {
    const {village, http} = await openLoadedVillage()
    village.select(KETTLE_BUILDING)

    const loading = village.load()
    await answer(http, {
      plan: {...PLAN, buildings: [TEAPOT_BUILDING]},
      ideas: [{...KETTLE, mergedIntoTitle: 'Tea set'}, TEAPOT]
    })
    await loading

    expect(village.selected()).toBeUndefined()
    expect(village.goneTitle()).toBeNull()
  })

  it('closes the card on Escape, but not before what lies over the Village', async () => {
    const {village} = await openLoadedVillage()
    village.select(KETTLE_BUILDING)
    const closedMenu = new KeyboardEvent('keydown', {cancelable: true})
    closedMenu.preventDefault()

    village.closeCardOnEscape(closedMenu)
    expect(village.selected()).toBeDefined()

    const sheet = TestBed.inject(Dialog).open(VillageComponent)
    village.closeCardOnEscape(new KeyboardEvent('keydown'))
    expect(village.selected()).toBeDefined()
    sheet.close()

    village.closeCardOnEscape(new KeyboardEvent('keydown'))
    expect(village.selected()).toBeUndefined()
  })
})
