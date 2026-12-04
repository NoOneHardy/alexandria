import { provideHttpClient } from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './app'

describe('App shell', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
  })

  async function renderWithHealthResponse(
    body: object | null,
    status = 200,
  ): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App)
    TestBed.tick()
    TestBed.inject(HttpTestingController)
      .expectOne('/api/health')
      .flush(body, { status, statusText: status === 200 ? 'OK' : 'Error' })
    await fixture.whenStable()
    return fixture.nativeElement as HTMLElement
  }

  it('shows the app name as the page heading', async () => {
    const root = await renderWithHealthResponse({ status: 'ok' })

    expect(root.querySelector('h1')?.textContent.trim()).toBe('Alexandria')
  })

  it('raises no alert while the server is healthy', async () => {
    const root = await renderWithHealthResponse({ status: 'ok' })

    expect(root.querySelector('[role="alert"]')).toBeNull()
  })

  it('alerts that the server is unavailable when the health check fails', async () => {
    const root = await renderWithHealthResponse(null, 503)

    expect(root.querySelector('[role="alert"]')?.textContent.trim()).toBe(
      'The server is unavailable.',
    )
  })

  it('alerts that the server is unavailable when the health response breaks the contract', async () => {
    const root = await renderWithHealthResponse({ status: 'degraded' })

    expect(root.querySelector('[role="alert"]')?.textContent.trim()).toBe(
      'The server is unavailable.',
    )
  })
})
