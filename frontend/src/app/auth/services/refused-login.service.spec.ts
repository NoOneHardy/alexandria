import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../shared/testing/flush-response'
import {RefusedLoginService} from './refused-login.service'

describe('RefusedLoginService', () => {
  let refusedLogins: RefusedLoginService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    refusedLogins = TestBed.inject(RefusedLoginService)
    http = TestBed.inject(HttpTestingController)
  })

  function loadAnswering(body: object | null, status = 200): Promise<unknown> {
    const loaded = refusedLogins.load()
    flushResponse(http.expectOne('/api/auth/refused-login'), body, status)
    return loaded
  }

  it('knows who GitHub logged in but was not let in', async () => {
    expect(
      await loadAnswering({login: 'tom-reuter', githubId: '48210377'})
    ).toEqual({login: 'tom-reuter', githubId: '48210377'})
  })

  it('knows nobody when the browser was not refused', async () => {
    expect(await loadAnswering(null, 204)).toBeNull()
  })

  it('fails on a response that breaks the contract', async () => {
    await expect(loadAnswering({login: 'tom-reuter'})).rejects.toThrow()
  })
})
