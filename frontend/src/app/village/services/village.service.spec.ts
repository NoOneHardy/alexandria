import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../shared/testing/flush-response'
import {VillageService} from './village.service'

const KETTLE_VILLAGE_PLAN = {
  neighbourhoods: [],
  buildings: [
    {
      ideaId: 'idea-1',
      form: 'brick',
      modelHash: null,
      shelved: false,
      colourKey: 'software',
      position: {x: 0, z: 0},
      variationSeed: 7,
      homeProblemId: null,
      title: 'Tea-minded kettle',
      hoverDetails: 'Software · Spark'
    }
  ],
  scenery: [],
  paths: [],
  roadStage: 'dirt'
}

describe('VillageService', () => {
  let village: VillageService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    village = TestBed.inject(VillageService)
    http = TestBed.inject(HttpTestingController)
  })

  it('reads the Village Plan', async () => {
    const reading = village.readPlan()
    flushResponse(http.expectOne('/api/village'), KETTLE_VILLAGE_PLAN)

    expect(await reading).toEqual(KETTLE_VILLAGE_PLAN)
  })

  it('refuses a Village Plan that breaks the contract', async () => {
    const reading = village.readPlan()
    flushResponse(http.expectOne('/api/village'), {buildings: 'none'})

    await expect(reading).rejects.toThrow()
  })

  it('reads the file of a building model', async () => {
    const file = new ArrayBuffer(4)

    const reading = village.readModelFile('kettle-hash')
    flushResponse(http.expectOne('/api/building-models/kettle-hash'), file)

    expect(await reading).toBe(file)
  })
})
