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

  it('asks for consent naming the Agent and its redirect host', async () => {
    const started = connectRequest.start('uid-2')
    answer('/connect/uid-2/api/interaction', {
      prompt: 'consent',
      agentName: 'Claude',
      redirectHost: 'claude.ai'
    })
    await started

    expect(connectRequest.state()).toEqual({
      step: 'consent',
      agentName: 'Claude',
      redirectHost: 'claude.ai'
    })
    expect(navigate).not.toHaveBeenCalled()
  })

  it.each(['allow', 'deny'] as const)(
    'sends the decision %s and goes where the server says',
    async (decision) => {
      const decided = connectRequest.decide('uid-2', decision)
      const request = http.expectOne('/connect/uid-2/api/consent')
      request.flush({redirectTo: '/oauth/authorize/uid-2'})
      await decided

      expect(request.request.method).toBe('POST')
      expect(request.request.body).toEqual({decision})
      expect(navigate).toHaveBeenCalledWith('/oauth/authorize/uid-2')
    }
  )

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
