import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {NavigationService} from '../../shared/services/navigation.service'
import {flushResponse} from '../../shared/testing/flush-response'
import {ConnectRequestService} from './connect-request.service'

describe('ConnectRequestService', () => {
  let connectRequest: ConnectRequestService
  let http: HttpTestingController
  const navigate = vi.fn<(url: string) => void>()

  beforeEach(() => {
    navigate.mockReset()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {provide: NavigationService, useValue: {navigate}}
      ]
    })
    connectRequest = TestBed.inject(ConnectRequestService)
    http = TestBed.inject(HttpTestingController)
  })

  function answer(url: string, body: object, status = 200): void {
    flushResponse(http.expectOne(url), body, status)
  }

  it('logs in straight away and goes where the server says', async () => {
    const started = connectRequest.start('uid-1')
    answer('/connect/uid-1/api/interaction', {prompt: 'login'})
    await vi.waitFor(() => {
      const login = http.expectOne('/connect/uid-1/api/login')
      expect(login.request.method).toBe('POST')
      login.flush({redirectTo: '/oauth/authorize/uid-1'})
    })
    await started

    expect(navigate).toHaveBeenCalledWith('/oauth/authorize/uid-1')
    expect(connectRequest.state()).toEqual({step: 'leaving'})
  })

  const CLAUDE_CONSENT = {
    agentName: 'Claude',
    accountName: 'Ada',
    returnAddress: {
      kind: 'website',
      address: 'claude.ai',
      mainDomain: 'claude.ai'
    }
  } as const

  async function openConsent(interactionUid: string): Promise<void> {
    const started = connectRequest.start(interactionUid)
    answer(`/connect/${interactionUid}/api/interaction`, {
      prompt: 'consent',
      ...CLAUDE_CONSENT
    })
    await started
  }

  it('asks for consent naming the Agent, the Account and the return address', async () => {
    await openConsent('uid-2')

    expect(connectRequest.state()).toEqual({
      step: 'consent',
      sending: null,
      answerNotSent: false,
      ...CLAUDE_CONSENT
    })
    expect(navigate).not.toHaveBeenCalled()
  })

  it.each(['allow', 'deny'] as const)(
    'sends the decision %s and goes where the server says',
    async (decision) => {
      await openConsent('uid-2')

      const decided = connectRequest.decide('uid-2', decision)
      const request = http.expectOne('/connect/uid-2/api/consent')
      expect(connectRequest.state()).toMatchObject({
        step: 'consent',
        sending: decision
      })
      request.flush({redirectTo: '/oauth/authorize/uid-2'})
      await decided

      expect(request.request.method).toBe('POST')
      expect(request.request.body).toEqual({decision})
      expect(navigate).toHaveBeenCalledWith('/oauth/authorize/uid-2')
      expect(connectRequest.state()).toEqual({step: 'leaving'})
    }
  )

  it('sends no second answer while the first is on its way', async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    await connectRequest.decide('uid-2', 'deny')
    const request = http.expectOne('/connect/uid-2/api/consent')
    request.flush({redirectTo: '/oauth/authorize/uid-2'})
    await decided

    expect(request.request.body).toEqual({decision: 'allow'})
  })

  it.each([0, 502])(
    'keeps the Connect Request open when the answer fails to send with status %i, so it can be sent again',
    async (status) => {
      await openConsent('uid-2')

      const decided = connectRequest.decide('uid-2', 'allow')
      http
        .expectOne('/connect/uid-2/api/consent')
        .error(new ProgressEvent('error'), {status})
      await decided

      expect(connectRequest.state()).toEqual({
        step: 'consent',
        sending: null,
        answerNotSent: true,
        ...CLAUDE_CONSENT
      })

      const again = connectRequest.decide('uid-2', 'allow')
      expect(connectRequest.state()).toMatchObject({
        sending: 'allow',
        answerNotSent: false
      })
      http
        .expectOne('/connect/uid-2/api/consent')
        .flush({redirectTo: '/oauth/authorize/uid-2'})
      await again

      expect(navigate).toHaveBeenCalledWith('/oauth/authorize/uid-2')
    }
  )

  it('leaves another Connect Request alone when the answer to an earlier one fails', async () => {
    await openConsent('uid-2')
    const decided = connectRequest.decide('uid-2', 'allow')
    const failing = http.expectOne('/connect/uid-2/api/consent')
    await openConsent('uid-3')

    failing.error(new ProgressEvent('error'))
    await decided

    expect(connectRequest.state()).toEqual({
      step: 'consent',
      sending: null,
      answerNotSent: false,
      ...CLAUDE_CONSENT
    })
  })

  it('reports a Connect Request that the server no longer knows when it is answered', async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    answer(
      '/connect/uid-2/api/consent',
      {type: 'about:blank', title: 'Authorization not found', status: 400},
      400
    )
    await decided

    expect(connectRequest.state()).toEqual({step: 'failed'})
  })

  it('reports a Connect Request that expired or belongs to another browser', async () => {
    const started = connectRequest.start('gone')
    answer(
      '/connect/gone/api/interaction',
      {type: 'about:blank', title: 'Authorization not found', status: 400},
      400
    )
    await started

    expect(connectRequest.state()).toEqual({step: 'failed'})
  })
})
