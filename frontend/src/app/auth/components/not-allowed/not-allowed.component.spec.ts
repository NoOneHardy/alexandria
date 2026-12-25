import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {NotAllowedComponent} from './not-allowed.component'

const TOM = {login: 'tom-reuter', githubId: '48210377'}

interface NotAllowed {
  refusedLogin: Signal<{login: string; githubId: string} | null | undefined>
}

describe('NotAllowedComponent', () => {
  let page: NotAllowed

  beforeEach(() => {
    vi.useFakeTimers()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    page = TestBed.createComponent(NotAllowedComponent)
      .componentInstance as unknown as NotAllowed
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function answerRefusedLogin(
    body: object | null,
    status = 200
  ): Promise<void> {
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/auth/refused-login'
      ),
      body,
      status
    )
    await vi.advanceTimersByTimeAsync(0)
  }

  it('shows who GitHub logged in, as the server knows it', async () => {
    expect(page.refusedLogin()).toBeUndefined()

    await answerRefusedLogin(TOM)

    expect(page.refusedLogin()).toEqual(TOM)
  })

  it.each([
    ['the browser was not refused', null, 204],
    ['the server fails', null, 500]
  ])('names nobody when %s', async (_case, body, status) => {
    await answerRefusedLogin(body, status)

    expect(page.refusedLogin()).toBeNull()
  })
})
