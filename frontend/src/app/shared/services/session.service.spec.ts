import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {SessionService} from './session.service'

const ada = {id: 'a1', displayName: 'Ada Lovelace', avatarUrl: null}

describe('SessionService', () => {
  let session: SessionService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    session = TestBed.inject(SessionService)
    http = TestBed.inject(HttpTestingController)
  })

  function loadAnswering(body: object | null, status = 200): Promise<unknown> {
    const loaded = session.load()
    flushResponse(http.expectOne('/api/me'), body, status)
    return loaded
  }

  it('knows the logged-in Account', async () => {
    expect(await loadAnswering(ada)).toEqual(ada)
    expect(session.account()).toEqual(ada)
  })

  it('knows nobody is logged in when the server rejects the session', async () => {
    expect(await loadAnswering(null, 401)).toBeNull()
    expect(session.account()).toBeNull()
  })

  it('asks the server only once while logged in', async () => {
    await loadAnswering(ada)

    expect(await session.load()).toEqual(ada)
    http.expectNone('/api/me')
  })

  it('fails on a response that breaks the Account contract', async () => {
    await expect(loadAnswering({displayName: 42})).rejects.toThrow()
  })

  it('forgets the Account after logging out', async () => {
    await loadAnswering(ada)

    const loggedOut = session.logOut()
    const request = http.expectOne('/api/auth/logout')
    flushResponse(request, null, 204)
    await loggedOut

    expect(request.request.method).toBe('POST')
    expect(session.account()).toBeNull()
  })
})
