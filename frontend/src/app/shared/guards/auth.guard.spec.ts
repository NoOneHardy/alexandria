import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {Router, provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {authGuard} from './auth.guard'

describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {path: 'login', children: []},
          {path: 'ideas/:id', children: [], canActivate: [authGuard]}
        ])
      ]
    })
  })

  async function navigateAnswering(
    url: string,
    me: object | null,
    status = 200
  ): Promise<string> {
    const router = TestBed.inject(Router)
    const navigation = router.navigateByUrl(url)
    const request = await vi.waitFor(() =>
      TestBed.inject(HttpTestingController).expectOne('/api/me')
    )
    flushResponse(request, me, status)
    await navigation
    return router.url
  }

  it('lets a logged-in person through', async () => {
    expect(
      await navigateAnswering('/ideas/42', {
        id: 'a1',
        displayName: 'Ada',
        avatarUrl: null
      })
    ).toBe('/ideas/42')
  })

  it('sends a logged-out person to login and back to the page asked for', async () => {
    expect(await navigateAnswering('/ideas/42?view=notes', null, 401)).toBe(
      '/login?returnTo=%2Fideas%2F42%3Fview%3Dnotes'
    )
  })

  it('tells the login page when the session of a browser that was logged in ran out', async () => {
    localStorage.setItem('alexandria-logged-in', 'true')

    expect(await navigateAnswering('/ideas/42', null, 401)).toBe(
      '/login?returnTo=%2Fideas%2F42&reason=expired'
    )
  })
})
