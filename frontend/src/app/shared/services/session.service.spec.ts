import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {DraftService} from './draft.service'
import {SessionService} from './session.service'

const ada = {id: 'a1', displayName: 'Ada Lovelace', avatarUrl: null}

describe('SessionService', () => {
  let session: SessionService
  let http: HttpTestingController

  function openBrowserTab(): void {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    session = TestBed.inject(SessionService)
    http = TestBed.inject(HttpTestingController)
  }

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    openBrowserTab()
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

  async function logOut(): Promise<void> {
    const loggedOut = session.logOut()
    flushResponse(http.expectOne('/api/auth/logout'), null, 204)
    await loggedOut
  }

  describe('a session that ended without logging out', () => {
    it('is noticed when the server rejects a browser that was logged in', async () => {
      await loadAnswering(ada)
      openBrowserTab()

      await loadAnswering(null, 401)

      expect(session.endedWithoutLogOut()).toBe(true)
    })

    it('is not claimed on a first visit', async () => {
      await loadAnswering(null, 401)

      expect(session.endedWithoutLogOut()).toBe(false)
    })

    it('is not claimed while logged in', async () => {
      await loadAnswering(ada)

      expect(session.endedWithoutLogOut()).toBe(false)
    })

    it('is not claimed after logging out', async () => {
      await loadAnswering(ada)
      await logOut()
      openBrowserTab()

      await loadAnswering(null, 401)

      expect(session.endedWithoutLogOut()).toBe(false)
    })
  })

  describe('text that is not saved yet', () => {
    const ANSWER_KEY = 'kettle:question-1:answer'

    it('is removed by logging out on purpose', async () => {
      await loadAnswering(ada)
      TestBed.inject(DraftService).keep(ANSWER_KEY, 'Because it boils')

      await logOut()

      expect(TestBed.inject(DraftService).read(ANSWER_KEY)).toBeNull()
    })

    it('stays when the session ended by itself', async () => {
      await loadAnswering(ada)
      TestBed.inject(DraftService).keep(ANSWER_KEY, 'Because it boils')

      session.end()
      openBrowserTab()
      await loadAnswering(ada)

      expect(TestBed.inject(DraftService).read(ANSWER_KEY)).toBe(
        'Because it boils'
      )
    })
  })
})
