import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {flushResponse} from '../testing/flush-response'
import {settle} from '../testing/settle'
import {OtherIdeasService} from './other-ideas.service'

const KETTLE = buildIdea({id: 'kettle'})

describe('OtherIdeasService', () => {
  let others: OtherIdeasService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OtherIdeasService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    others = TestBed.inject(OtherIdeasService)
    http = TestBed.inject(HttpTestingController)
  })

  it('keeps the newest load when an older one answers last', async () => {
    others.load()
    const older = http.expectOne('/api/ideas')
    others.load()
    flushResponse(http.expectOne('/api/ideas'), [{...KETTLE, version: 2}])
    flushResponse(older, [KETTLE])
    await settle()

    expect(others.ideas().map(({version}) => version)).toEqual([2])
  })

  it('keeps the Ideas it has when loading them again fails', async () => {
    others.load()
    flushResponse(http.expectOne('/api/ideas'), [KETTLE])
    await settle()
    others.load()
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    await settle()

    expect(others.state()).toBe('loaded')
    expect(others.ideas()).toEqual([KETTLE])
  })

  it('says that the first load failed', async () => {
    others.load()
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    await settle()

    expect(others.state()).toBe('not-loaded')
  })
})
