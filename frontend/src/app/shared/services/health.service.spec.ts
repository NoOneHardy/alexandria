import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {HealthService} from './health.service'

describe('HealthService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
  })

  async function checkHealthAnswering(
    body: object | null,
    status = 200
  ): Promise<HealthService> {
    const health = TestBed.inject(HealthService)
    TestBed.tick()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/health'),
      body,
      status
    )
    await TestBed.inject(ApplicationRef).whenStable()
    return health
  }

  it('treats the server as available while it is healthy', async () => {
    const health = await checkHealthAnswering({status: 'ok'})

    expect(health.serverUnavailable()).toBe(false)
  })

  it('treats the server as unavailable when the health check fails', async () => {
    const health = await checkHealthAnswering(null, 503)

    expect(health.serverUnavailable()).toBe(true)
  })

  it('treats the server as unavailable when the health response breaks the contract', async () => {
    const health = await checkHealthAnswering({status: 'degraded'})

    expect(health.serverUnavailable()).toBe(true)
  })
})
