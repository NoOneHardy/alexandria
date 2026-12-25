import {
  HttpClient,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {Router, provideRouter} from '@angular/router'
import {firstValueFrom} from 'rxjs'
import {beforeEach, describe, expect, it} from 'vitest'
import {ExpiredSessionService} from './expired-session.service'
import {SessionService} from './session.service'
import {flushResponse} from '../testing/flush-response'

const ADA = {id: 'a1', displayName: 'Ada Lovelace', avatarUrl: null}
const IDEA_URL = '/ideas/42?view=notes'

describe('ExpiredSessionService', () => {
  let http: HttpTestingController
  let router: Router
  let session: SessionService

  beforeEach(async () => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([
            (request, next) =>
              TestBed.inject(ExpiredSessionService).watchRequest(request, next)
          ])
        ),
        provideHttpClientTesting(),
        provideRouter([
          {path: 'login', children: []},
          {path: 'ideas/:id', children: []},
          {path: 'capture', outlet: 'sheet', children: []}
        ])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    router = TestBed.inject(Router)
    session = TestBed.inject(SessionService)
    await router.navigateByUrl(IDEA_URL)
  })

  async function logIn(): Promise<void> {
    const loaded = session.load()
    flushResponse(http.expectOne('/api/me'), ADA)
    await loaded
  }

  async function requestAnswering(url: string, status: number): Promise<void> {
    const answered = firstValueFrom(TestBed.inject(HttpClient).get(url)).catch(
      () => null
    )
    flushResponse(http.expectOne(url), null, status)
    await answered
    await new Promise((resolve) => setTimeout(resolve))
  }

  it('leads a person whose session ran out while the page was open to the login page, with the reason and the page they were on', async () => {
    await logIn()

    await requestAnswering('/api/ideas/42', 401)

    expect(router.url).toBe(
      '/login?returnTo=%2Fideas%2F42%3Fview%3Dnotes&reason=expired'
    )
    expect(session.account()).toBeNull()
    expect(session.endedWithoutLogOut()).toBe(true)
  })

  it('leaves an open sheet behind, and comes back to it', async () => {
    await router.navigateByUrl('/ideas/42(sheet:capture)')
    await logIn()

    await requestAnswering('/api/ideas', 401)

    expect(router.parseUrl(router.url).root.children).not.toHaveProperty(
      'sheet'
    )
    expect(router.parseUrl(router.url).queryParams).toEqual({
      returnTo: '/ideas/42(sheet:capture)',
      reason: 'expired'
    })
  })

  it('still fails the request, so that its caller keeps what was typed', async () => {
    await logIn()
    const answered = firstValueFrom(
      TestBed.inject(HttpClient).get('/api/ideas/42')
    )
    flushResponse(http.expectOne('/api/ideas/42'), null, 401)

    await expect(answered).rejects.toMatchObject({status: 401})
  })

  it('keeps the page of the first of several requests that fail together', async () => {
    await logIn()

    await requestAnswering('/api/ideas/42', 401)
    await requestAnswering('/api/problems', 401)

    expect(router.url).toBe(
      '/login?returnTo=%2Fideas%2F42%3Fview%3Dnotes&reason=expired'
    )
  })

  it.each([
    ['a failure that is not about the session', '/api/ideas/42', 409],
    ['a server error', '/api/ideas/42', 500]
  ])('stays on the page after %s', async (_case, url, status) => {
    await logIn()

    await requestAnswering(url, status)

    expect(router.url).toBe(IDEA_URL)
    expect(session.account()).toEqual(ADA)
  })

  it.each([
    ['the login endpoints', '/api/auth/refused-login'],
    ['a Connect Request', '/connect/abc/api/interaction']
  ])('leaves a 401 from %s to its caller', async (_case, url) => {
    await logIn()

    await requestAnswering(url, 401)

    expect(router.url).toBe(IDEA_URL)
    expect(session.account()).toEqual(ADA)
  })

  it('claims no ended session when nobody was logged in', async () => {
    const loaded = session.load()
    flushResponse(http.expectOne('/api/me'), null, 401)
    await loaded

    await requestAnswering('/api/ideas/42', 401)

    expect(router.url).toBe(IDEA_URL)
  })
})
