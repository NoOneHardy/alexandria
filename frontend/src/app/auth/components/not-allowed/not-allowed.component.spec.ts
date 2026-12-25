import {Clipboard} from '@angular/cdk/clipboard'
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
  copyOutcome: Signal<'copied' | 'failed' | null>
  copyId(githubId: string): void
}

describe('NotAllowedComponent', () => {
  let page: NotAllowed
  let copiedTexts: string[]
  let copySucceeds: boolean

  beforeEach(() => {
    vi.useFakeTimers()
    copiedTexts = []
    copySucceeds = true
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: Clipboard,
          useValue: {
            copy: (text: string) => {
              copiedTexts.push(text)
              return copySucceeds
            }
          }
        }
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

  it('copies the ID and says so for two seconds', () => {
    page.copyId(TOM.githubId)

    expect(copiedTexts).toEqual(['48210377'])
    expect(page.copyOutcome()).toBe('copied')
    vi.advanceTimersByTime(1999)
    expect(page.copyOutcome()).toBe('copied')
    vi.advanceTimersByTime(1)
    expect(page.copyOutcome()).toBeNull()
  })

  it('says so for two seconds when the clipboard refuses', () => {
    copySucceeds = false

    page.copyId(TOM.githubId)

    expect(page.copyOutcome()).toBe('failed')
    vi.advanceTimersByTime(2000)
    expect(page.copyOutcome()).toBeNull()
  })

  it('keeps saying so for two seconds after the latest of two copies', () => {
    page.copyId(TOM.githubId)
    vi.advanceTimersByTime(1500)
    page.copyId(TOM.githubId)
    vi.advanceTimersByTime(1500)

    expect(page.copyOutcome()).toBe('copied')
  })
})
