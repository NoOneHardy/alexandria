import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {VillageState} from '../../models/village-state'
import {buildTestBuilding} from '../../testing/build-test-building'
import {buildTestPlan} from '../../testing/build-test-plan'
import {IdeasService} from '../../../shared/services/ideas.service'
import {VillageComponent} from './village.component'

const KETTLE_PLAN = buildTestPlan({
  buildings: [buildTestBuilding('kettle', 'brick', 0, 0)]
})

interface Village {
  state: Signal<VillageState>
  plan: Signal<VillagePlan | undefined>
  loadPlan: () => Promise<void>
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

  it('shows the first Idea once it is captured over the empty Village', async () => {
    const {village, http} = openVillage()
    flushResponse(http.expectOne('/api/village'), {
      ...KETTLE_PLAN,
      buildings: []
    })
    await settle()
    TestBed.tick()
    expect(village.state()).toBe('first-use')
    http.expectNone('/api/village')

    TestBed.inject(IdeasService).acknowledgeCapture('kettle')
    TestBed.tick()
    flushResponse(http.expectOne('/api/village'), KETTLE_PLAN)
    await settle()

    expect(village.state()).toBe('loaded')
  })

  it('is loading until the Village arrives', async () => {
    const {village, http} = openVillage()

    expect(village.state()).toBe('loading')

    flushResponse(http.expectOne('/api/village'), KETTLE_PLAN)
    await settle()

    expect(village.state()).toBe('loaded')
    expect(village.plan()).toEqual(KETTLE_PLAN)
  })

  it('is at first use while no Building stands', async () => {
    const {village, http} = openVillage()

    flushResponse(http.expectOne('/api/village'), buildTestPlan())
    await settle()

    expect(village.state()).toBe('first-use')
  })

  it('is not loaded when the backend fails, and loads again on request', async () => {
    const {village, http} = openVillage()
    flushResponse(http.expectOne('/api/village'), null, 503)
    await settle()

    expect(village.state()).toBe('not-loaded')

    const loading = village.loadPlan()

    expect(village.state()).toBe('loading')

    flushResponse(http.expectOne('/api/village'), KETTLE_PLAN)
    await loading

    expect(village.state()).toBe('loaded')
  })

  it('says that 3D graphics are missing without WebGL, and loads nothing', () => {
    const {village, http} = openVillage(null)

    expect(village.state()).toBe('no-3d-graphics')
    http.expectNone('/api/village')
  })
})
