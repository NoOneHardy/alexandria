import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {Session} from './session'

const ada = {id: 'a1', displayName: 'Ada Lovelace', avatarUrl: null}

describe('Session', () => {
  let session: Session
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    session = TestBed.inject(Session)
    http = TestBed.inject(HttpTestingController)
  })

  function loadAnswering(body: object | null, status = 200): Promise<unknown> {
    const loaded = session.load()
    http
      .expectOne('/api/me')
      .flush(body, {status, statusText: status === 200 ? 'OK' : 'Error'})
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

    const loggedOut = session.logout()
    const request = http.expectOne('/api/auth/logout')
    request.flush(null, {status: 204, statusText: 'No Content'})
    await loggedOut

    expect(request.request.method).toBe('POST')
    expect(session.account()).toBeNull()
  })
})
