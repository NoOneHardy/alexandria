import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {BrokenConnectRequest} from '@alexandria/common/broken-connect-request-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {BrokenConnectRequestComponent} from './broken-connect-request.component'

interface BrokenRequestPage {
  brokenRequest: Signal<BrokenConnectRequest | null | undefined>
  texts: Signal<{
    explanation: string
    advice: string
    askedAddress: string | null
    nameItChose: string | null
  } | null>
  details: Signal<{name: string; value: string}[]>
  detailsToCopy: Signal<string>
}

const WRONG_ADDRESS: BrokenConnectRequest = {
  kind: 'wrong-return-address',
  error: 'invalid_redirect_uri',
  description:
    'redirect_uri did not match any of the client’s registered redirect_uris',
  agentKnown: true,
  agentName: 'Claude',
  returnAddress: 'http://localhost:6274/oauth/callback',
  time: '2026-12-25T14:32:08.000Z'
}

describe('BrokenConnectRequestComponent', () => {
  let page: BrokenRequestPage

  beforeEach(() => {
    vi.useFakeTimers()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    page = TestBed.createComponent(BrokenConnectRequestComponent)
      .componentInstance as unknown as BrokenRequestPage
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function answerBrokenRequest(
    body: object | null,
    status = 200
  ): Promise<void> {
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/auth/broken-connect-request'
      ),
      body,
      status
    )
    await vi.advanceTimersByTimeAsync(0)
  }

  it('shows the broken request as the server knows it', async () => {
    expect(page.brokenRequest()).toBeUndefined()

    await answerBrokenRequest(WRONG_ADDRESS)

    expect(page.brokenRequest()).toEqual(WRONG_ADDRESS)
  })

  it.each([
    ['the browser had no broken request', null, 204],
    ['the server fails', null, 500]
  ])('shows no details when %s', async (_case, body, status) => {
    await answerBrokenRequest(body, status)

    expect(page.brokenRequest()).toBeNull()
    expect(page.details()).toEqual([])
  })

  it('lists the error, its description, the return address, the Agent and the time', async () => {
    await answerBrokenRequest(WRONG_ADDRESS)

    expect(page.details()).toEqual([
      {name: 'Error', value: 'invalid_redirect_uri'},
      {
        name: 'Description',
        value:
          'redirect_uri did not match any of the client’s registered redirect_uris'
      },
      {name: 'Return address', value: 'http://localhost:6274/oauth/callback'},
      {name: 'Agent', value: 'Claude'},
      {name: 'Time', value: '2026-12-25 14:32:08 UTC'}
    ])
  })

  it('copies the details one to a line', async () => {
    await answerBrokenRequest({
      ...WRONG_ADDRESS,
      kind: 'unknown-agent',
      error: 'invalid_client',
      description: 'client is invalid',
      agentKnown: false,
      agentName: null,
      returnAddress: null
    })

    expect(page.detailsToCopy()).toBe(
      'Error: invalid_client\nDescription: client is invalid\nAgent: not known\nTime: 2026-12-25 14:32:08 UTC'
    )
  })

  it('leaves out a description and a return address that the request lacks', async () => {
    await answerBrokenRequest({
      ...WRONG_ADDRESS,
      description: null,
      returnAddress: null
    })

    expect(page.details().map(({name}) => name)).toEqual([
      'Error',
      'Agent',
      'Time'
    ])
  })

  it.each([
    [true, 'Claude', 'Claude'],
    [true, null, 'without a name'],
    [false, null, 'not known']
  ])(
    'names an Agent that is known: %s, with the name %s, as "%s"',
    async (agentKnown, agentName, detail) => {
      await answerBrokenRequest({...WRONG_ADDRESS, agentKnown, agentName})

      expect(page.details()).toContainEqual({name: 'Agent', value: detail})
    }
  )

  it.each([
    [
      'Claude',
      '“Claude” wants to send you back to an address it didn’t register.'
    ],
    [
      null,
      'The Agent without a name wants to send you back to an address it didn’t register.'
    ]
  ])(
    'says of the Agent %s that it asks for a wrong return address, and shows that address',
    async (agentName, explanation) => {
      await answerBrokenRequest({...WRONG_ADDRESS, agentName})

      expect(page.texts()).toEqual({
        explanation,
        advice:
          'if you started this yourself, paste the details into the Agent. If you came here through a link, close this tab.',
        askedAddress: 'http://localhost:6274/oauth/callback',
        nameItChose: agentName
      })
    }
  )

  it.each([
    [
      'unknown-agent',
      'Alexandria doesn’t know this Agent. It may have been registered before and been removed since.',
      'remove Alexandria from the Agent’s settings and add it again. If that doesn’t help, paste the details into the Agent.'
    ],
    [
      'other',
      'Alexandria can’t work with what the Agent asked for.',
      'start again from the Agent. If that doesn’t help, paste the details into the Agent.'
    ]
  ])(
    'explains a request of the kind %s without the address it asked for',
    async (kind, explanation, advice) => {
      await answerBrokenRequest({...WRONG_ADDRESS, kind})

      expect(page.texts()).toEqual({
        explanation,
        advice,
        askedAddress: null,
        nameItChose: null
      })
    }
  )

  it('leaves a request that is no longer open to the screen for that', async () => {
    await answerBrokenRequest({...WRONG_ADDRESS, kind: 'no-longer-open'})

    expect(page.texts()).toBeNull()
  })

  it('shows a time it can’t read as it came', async () => {
    await answerBrokenRequest({...WRONG_ADDRESS, time: 'some time'})

    expect(page.details()).toContainEqual({name: 'Time', value: 'some time'})
  })
})
