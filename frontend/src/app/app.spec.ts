import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {App} from './app'

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
  })

  async function createAppAfterHealthResponse(
    body: object | null,
    status = 200
  ): Promise<App> {
    const app = TestBed.runInInjectionContext(() => new App())
    TestBed.tick()
    TestBed.inject(HttpTestingController)
      .expectOne('/api/health')
      .flush(body, {status, statusText: status === 200 ? 'OK' : 'Error'})
    await TestBed.inject(ApplicationRef).whenStable()
    return app
  }

  it('treats the server as available while it is healthy', async () => {
    const app = await createAppAfterHealthResponse({status: 'ok'})

    expect(app.serverUnavailable()).toBe(false)
  })

  it('treats the server as unavailable when the health check fails', async () => {
    const app = await createAppAfterHealthResponse(null, 503)

    expect(app.serverUnavailable()).toBe(true)
  })

  it('treats the server as unavailable when the health response breaks the contract', async () => {
    const app = await createAppAfterHealthResponse({status: 'degraded'})

    expect(app.serverUnavailable()).toBe(true)
  })
})
