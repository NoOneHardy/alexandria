import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {Router} from '@angular/router'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {NavigationService} from '../../shared/services/navigation.service'
import {flushResponse} from '../../shared/testing/flush-response'
import {ConnectRequestService} from './connect-request.service'

describe('ConnectRequestService', () => {
  let connectRequest: ConnectRequestService
  let http: HttpTestingController
  const navigate = vi.fn<(url: string) => void>()
  const navigateByUrl =
    vi.fn<(url: string, extras: {replaceUrl: boolean}) => Promise<boolean>>()

  beforeEach(() => {
    sessionStorage.clear()
    navigate.mockReset()
    navigateByUrl.mockReset().mockResolvedValue(true)
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {provide: NavigationService, useValue: {navigate}},
        {provide: Router, useValue: {navigateByUrl}}
      ]
    })
    connectRequest = TestBed.inject(ConnectRequestService)
    http = TestBed.inject(HttpTestingController)
  })

  function answer(url: string, body: object, status = 200): void {
    flushResponse(http.expectOne(url), body, status)
  }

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

  const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback'
  const GONE = {
    type: 'about:blank',
    title: 'Authorization not found',
    status: 400
  }

  // Answers a request that the service only sends after an earlier answer.
  async function answerNext(
    url: string,
    body: object,
    status = 200
  ): Promise<void> {
    await vi.waitFor(() => {
      answer(url, body, status)
    })
  }

  // Wrapped, since awaiting a bare promise would wait for the whole start.
  async function startAtLogin(
    interactionUid: string
  ): Promise<{started: Promise<void>}> {
    const started = connectRequest.start(interactionUid)
    answer(`/connect/${interactionUid}/api/interaction`, {
      prompt: 'login',
      agentName: CLAUDE_CONSENT.agentName,
      returnAddress: CLAUDE_CONSENT.returnAddress
    })
    await vi.waitFor(() => {
      const login = http.expectOne(`/connect/${interactionUid}/api/login`)
      expect(login.request.method).toBe('POST')
      login.flush({redirectTo: `/oauth/authorize/${interactionUid}`})
    })
    return {started}
  }

  it('logs in straight away and opens the consent screen that the server names, in place of this page', async () => {
    const {started} = await startAtLogin('uid-1')
    await answerNext('/oauth/authorize/uid-1', {
      redirectTo: '/connect/uid-2',
      outcome: 'asks'
    })
    await started

    expect(navigateByUrl).toHaveBeenCalledWith('/connect/uid-2', {
      replaceUrl: true
    })
    expect(navigate).not.toHaveBeenCalled()
    expect(connectRequest.state()).toEqual({step: 'loading'})
  })

  it('takes up a request that the server names with its origin', async () => {
    const resumeUrl = `${location.origin}/oauth/authorize/uid-1`
    const started = connectRequest.start('uid-1')
    answer('/connect/uid-1/api/interaction', {
      prompt: 'login',
      agentName: null,
      returnAddress: CLAUDE_CONSENT.returnAddress
    })
    await answerNext('/connect/uid-1/api/login', {redirectTo: resumeUrl})
    await answerNext(resumeUrl, {
      redirectTo: '/connect/uid-2',
      outcome: 'asks'
    })
    await started

    expect(navigateByUrl).toHaveBeenCalledWith('/connect/uid-2', {
      replaceUrl: true
    })
  })

  it('never follows a login that leads to another site', async () => {
    const started = connectRequest.start('uid-1')
    answer('/connect/uid-1/api/interaction', {
      prompt: 'login',
      agentName: null,
      returnAddress: CLAUDE_CONSENT.returnAddress
    })
    await answerNext('/connect/uid-1/api/login', {
      redirectTo: 'https://evil.example/oauth/authorize/uid-1'
    })
    await started

    http.verify()
    expect(navigateByUrl).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('opens the login page in place of this page when nobody is logged in', async () => {
    const started = connectRequest.start('uid-1')
    answer('/connect/uid-1/api/interaction', {
      prompt: 'login',
      agentName: null,
      returnAddress: CLAUDE_CONSENT.returnAddress
    })
    await answerNext('/connect/uid-1/api/login', {
      redirectTo: '/login?returnTo=%2Fconnect%2Fuid-1'
    })
    await started

    expect(navigateByUrl).toHaveBeenCalledWith(
      '/login?returnTo=%2Fconnect%2Fuid-1',
      {replaceUrl: true}
    )
    http.verify()
  })

  it('goes back to an Agent that is already connected, and says so', async () => {
    const {started} = await startAtLogin('uid-1')
    await answerNext('/oauth/authorize/uid-1', {
      redirectTo: `${CLAUDE_CALLBACK}?code=c1&state=s`,
      outcome: 'connected'
    })
    await started

    expect(connectRequest.state()).toEqual({
      step: 'leaving',
      outcome: 'already',
      agentName: 'Claude',
      returnAddress: CLAUDE_CONSENT.returnAddress,
      destination: `${CLAUDE_CALLBACK}?code=c1&state=s`
    })
    expect(navigate).toHaveBeenCalledWith(`${CLAUDE_CALLBACK}?code=c1&state=s`)
  })

  it('says that the Agent was not connected when the server sends it back with an error', async () => {
    const {started} = await startAtLogin('uid-1')
    await answerNext('/oauth/authorize/uid-1', {
      redirectTo: `${CLAUDE_CALLBACK}?error=invalid_scope`,
      outcome: 'refused'
    })
    await started

    expect(connectRequest.state()).toMatchObject({
      step: 'leaving',
      outcome: 'deny'
    })
  })

  it.each([
    ['allow', 'connected', '?code=c1&state=s', 'allow'],
    ['deny', 'refused', '?error=access_denied&state=s', 'deny'],
    ['allow', 'refused', '?error=server_error', 'deny'],
    // An Agent can register an address that holds a code or an error itself.
    ['deny', 'refused', '?code=1&error=access_denied', 'deny'],
    ['allow', 'connected', '?error=1&code=c1', 'allow'],
    // A refusal is never shown as anything else.
    ['deny', 'connected', '?code=c1', 'deny']
  ] as const)(
    'sends the decision %s, which the server answers as %s, and goes back to the Agent with %s as %s',
    async (decision, resumeOutcome, query, outcome) => {
      await openConsent('uid-2')

      const decided = connectRequest.decide('uid-2', decision)
      const request = http.expectOne('/connect/uid-2/api/consent')
      expect(connectRequest.state()).toMatchObject({
        step: 'consent',
        sending: decision
      })
      request.flush({redirectTo: '/oauth/authorize/uid-2'})
      await answerNext('/oauth/authorize/uid-2', {
        redirectTo: CLAUDE_CALLBACK + query,
        outcome: resumeOutcome
      })
      await decided

      expect(request.request.method).toBe('POST')
      expect(request.request.body).toEqual({decision})
      expect(navigate).toHaveBeenCalledWith(CLAUDE_CALLBACK + query)
      expect(connectRequest.state()).toEqual({
        step: 'leaving',
        outcome,
        agentName: 'Claude',
        returnAddress: CLAUDE_CONSENT.returnAddress,
        destination: CLAUDE_CALLBACK + query
      })
    }
  )

  it("opens an app's own link", async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    answer('/connect/uid-2/api/consent', {redirectTo: '/oauth/authorize/uid-2'})
    await answerNext('/oauth/authorize/uid-2', {
      redirectTo: 'com.example.fernschreiber:/connected?code=c1',
      outcome: 'connected'
    })
    await decided

    expect(navigate).toHaveBeenCalledWith(
      'com.example.fernschreiber:/connected?code=c1'
    )
  })

  it.each([
    'javascript:alert(1)//?code=c1',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://alexandria.example/1'
  ])('never opens %s as an Agent’s address', async (redirectTo) => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    answer('/connect/uid-2/api/consent', {redirectTo: '/oauth/authorize/uid-2'})
    await answerNext('/oauth/authorize/uid-2', {
      redirectTo,
      outcome: 'connected'
    })
    await decided

    expect(navigate).not.toHaveBeenCalled()
    expect(navigateByUrl).not.toHaveBeenCalled()
    expect(connectRequest.state()).toMatchObject({step: 'answer-saved'})
  })

  it('never opens an address on another site as a page of Alexandria', async () => {
    const {started} = await startAtLogin('uid-1')
    await answerNext('/oauth/authorize/uid-1', {
      redirectTo: '//evil.example/connect/uid-2',
      outcome: 'asks'
    })
    await started

    expect(navigateByUrl).not.toHaveBeenCalled()
  })

  it('sends no second answer while the first is on its way', async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    await connectRequest.decide('uid-2', 'deny')
    const request = http.expectOne('/connect/uid-2/api/consent')
    request.flush({redirectTo: '/oauth/authorize/uid-2'})
    await answerNext('/oauth/authorize/uid-2', {
      redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
      outcome: 'connected'
    })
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
      await answerNext('/oauth/authorize/uid-2', {
        redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
        outcome: 'connected'
      })
      await again

      expect(navigate).toHaveBeenCalledWith(`${CLAUDE_CALLBACK}?code=c1`)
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

  describe('once the answer is saved but the way back fails to open', () => {
    const SAVED = {
      step: 'answer-saved',
      answer: 'allow',
      agentName: 'Claude',
      returnAddress: CLAUDE_CONSENT.returnAddress,
      retrying: false
    }

    async function saveAnswerWithoutGoingBack(): Promise<void> {
      await openConsent('uid-2')
      const decided = connectRequest.decide('uid-2', 'allow')
      answer('/connect/uid-2/api/consent', {
        redirectTo: '/oauth/authorize/uid-2'
      })
      await vi.waitFor(() => {
        http
          .expectOne('/oauth/authorize/uid-2')
          .error(new ProgressEvent('error'))
      })
      await decided
    }

    it('keeps the answer and no longer offers the decision', async () => {
      await saveAnswerWithoutGoingBack()

      expect(connectRequest.state()).toEqual(SAVED)

      await connectRequest.decide('uid-2', 'deny')
      http.verify()
      expect(connectRequest.state()).toEqual(SAVED)
    })

    it('tries only the way back again, without sending the answer twice', async () => {
      await saveAnswerWithoutGoingBack()

      const wentBack = connectRequest.goBackAgain()
      expect(connectRequest.state()).toEqual({...SAVED, retrying: true})
      await connectRequest.goBackAgain()
      answer('/oauth/authorize/uid-2', {
        redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
        outcome: 'connected'
      })
      await wentBack

      http.verify()
      expect(navigate).toHaveBeenCalledWith(`${CLAUDE_CALLBACK}?code=c1`)
      expect(connectRequest.state()).toMatchObject({
        step: 'leaving',
        outcome: 'allow'
      })
    })

    it('says again that it didn’t work when the way back fails once more', async () => {
      await saveAnswerWithoutGoingBack()
      const before = connectRequest.state()

      const wentBack = connectRequest.goBackAgain()
      http.expectOne('/oauth/authorize/uid-2').error(new ProgressEvent('error'))
      await wentBack

      expect(connectRequest.state()).toEqual(SAVED)
      expect(connectRequest.state()).not.toBe(before)
    })

    it('says what was answered once the request is gone', async () => {
      await saveAnswerWithoutGoingBack()

      const wentBack = connectRequest.goBackAgain()
      answer('/oauth/authorize/uid-2', {error: 'invalid_request'}, 400)
      await answerNext('/connect/uid-2/api/interaction', {
        prompt: 'none',
        answer: 'allow',
        agentName: 'Claude'
      })
      await wentBack

      expect(connectRequest.state()).toEqual({
        step: 'answered',
        answer: 'allow',
        agentName: 'Claude'
      })
    })

    it('goes back nowhere while no answer is saved', async () => {
      await openConsent('uid-2')

      await connectRequest.goBackAgain()

      http.verify()
      expect(connectRequest.state()).toMatchObject({step: 'consent'})
    })
  })

  describe('when another Connect Request was opened in the meantime', () => {
    it('drops where an earlier login leads', async () => {
      const {started} = await startAtLogin('uid-1')
      const resume = await vi.waitFor(() =>
        http.expectOne('/oauth/authorize/uid-1')
      )
      await openConsent('uid-3')

      resume.flush({
        redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
        outcome: 'connected'
      })
      await started

      expect(navigate).not.toHaveBeenCalled()
      expect(connectRequest.state()).toMatchObject({step: 'consent'})
    })

    it('drops the login of an earlier request', async () => {
      const started = connectRequest.start('uid-1')
      answer('/connect/uid-1/api/interaction', {
        prompt: 'login',
        agentName: null,
        returnAddress: CLAUDE_CONSENT.returnAddress
      })
      const login = await vi.waitFor(() =>
        http.expectOne('/connect/uid-1/api/login')
      )
      await openConsent('uid-3')

      login.flush({redirectTo: '/oauth/authorize/uid-1'})
      await started

      http.verify()
      expect(navigateByUrl).not.toHaveBeenCalled()
    })

    it('drops where an earlier answer leads', async () => {
      await openConsent('uid-2')
      const decided = connectRequest.decide('uid-2', 'allow')
      answer('/connect/uid-2/api/consent', {
        redirectTo: '/oauth/authorize/uid-2'
      })
      const resume = await vi.waitFor(() =>
        http.expectOne('/oauth/authorize/uid-2')
      )
      await openConsent('uid-3')

      resume.flush({
        redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
        outcome: 'connected'
      })
      await decided

      expect(navigate).not.toHaveBeenCalled()
      expect(connectRequest.state()).toMatchObject({
        step: 'consent',
        sending: null
      })
    })

    it('drops why an earlier answer met a request that is gone', async () => {
      await openConsent('uid-2')
      const decided = connectRequest.decide('uid-2', 'allow')
      answer('/connect/uid-2/api/consent', GONE, 400)
      const why = await vi.waitFor(() =>
        http.expectOne('/connect/uid-2/api/interaction')
      )
      await openConsent('uid-3')

      why.flush(GONE, {status: 400, statusText: 'Error'})
      await decided

      expect(connectRequest.state()).toMatchObject({step: 'consent'})
    })
  })

  it('opens the Agent’s address again on request', async () => {
    const {started} = await startAtLogin('uid-1')
    await answerNext('/oauth/authorize/uid-1', {
      redirectTo: `${CLAUDE_CALLBACK}?code=c1`,
      outcome: 'connected'
    })
    await started
    navigate.mockReset()

    connectRequest.openDestinationAgain()

    expect(navigate).toHaveBeenCalledWith(`${CLAUDE_CALLBACK}?code=c1`)
  })

  it('says that the Connect Request ran out while its consent screen was open', async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    answer('/connect/uid-2/api/consent', GONE, 400)
    await answerNext('/connect/uid-2/api/interaction', GONE, 400)
    await decided

    expect(connectRequest.state()).toEqual({
      step: 'ran-out',
      agentName: 'Claude'
    })
  })

  it('says what was answered when the answer meets a Connect Request answered elsewhere', async () => {
    await openConsent('uid-2')

    const decided = connectRequest.decide('uid-2', 'allow')
    answer('/connect/uid-2/api/consent', GONE, 400)
    await answerNext('/connect/uid-2/api/interaction', {
      prompt: 'none',
      answer: 'deny',
      agentName: 'Claude'
    })
    await decided

    expect(connectRequest.state()).toEqual({
      step: 'answered',
      answer: 'deny',
      agentName: 'Claude'
    })
  })

  it('says what was answered when the page is opened again after the answer', async () => {
    const started = connectRequest.start('uid-2')
    answer('/connect/uid-2/api/interaction', {
      prompt: 'none',
      answer: 'allow',
      agentName: null
    })
    await started

    expect(connectRequest.state()).toEqual({
      step: 'answered',
      answer: 'allow',
      agentName: null
    })
  })

  it('reports a Connect Request that expired or belongs to another browser', async () => {
    const started = connectRequest.start('gone')
    answer('/connect/gone/api/interaction', GONE, 400)
    await started

    expect(connectRequest.state()).toEqual({step: 'no-longer-open'})
  })

  it.each([0, 502])(
    'reports that Alexandria doesn’t answer with status %i, and opens the request on a second try',
    async (status) => {
      const started = connectRequest.start('uid-2')
      http
        .expectOne('/connect/uid-2/api/interaction')
        .error(new ProgressEvent('error'), {status})
      await started

      expect(connectRequest.state()).toEqual({step: 'unreachable'})

      await openConsent('uid-2')
      expect(connectRequest.state()).toMatchObject({step: 'consent'})
    }
  )

  describe('the Agent that waits behind the login page', () => {
    it.each([undefined, '/', '/ideas/42', '/connect', '/connect/uid-1/api'])(
      'is nobody when the page leads back to %s',
      async (returnTo) => {
        expect(await connectRequest.openRequestBehindLogin(returnTo)).toBeNull()
        http.verify()
      }
    )

    it.each(['login', 'consent'])(
      'is the Agent of a Connect Request that asks for %s',
      async (prompt) => {
        const found = connectRequest.openRequestBehindLogin('/connect/uid-1')
        answer('/connect/uid-1/api/interaction', {
          prompt,
          agentName: 'Claude',
          accountName: 'Ada',
          returnAddress: CLAUDE_CONSENT.returnAddress
        })

        expect(await found).toEqual({
          state: 'waiting',
          agent: {name: 'Claude', returnAddress: CLAUDE_CONSENT.returnAddress}
        })
      }
    )

    it('is gone when the Connect Request is no longer open', async () => {
      const found = connectRequest.openRequestBehindLogin('/connect/uid-1')
      answer('/connect/uid-1/api/interaction', GONE, 400)

      expect(await found).toEqual({state: 'ran-out', agentLabel: null})
    })

    it('is still named once its Connect Request is no longer open', async () => {
      const waiting = connectRequest.openRequestBehindLogin('/connect/uid-1')
      answer('/connect/uid-1/api/interaction', {
        prompt: 'login',
        ...CLAUDE_CONSENT
      })
      await waiting

      const found = connectRequest.openRequestBehindLogin('/connect/uid-1')
      answer('/connect/uid-1/api/interaction', GONE, 400)

      expect(await found).toEqual({state: 'ran-out', agentLabel: '“Claude”'})
    })

    it('is nobody when the Connect Request was answered', async () => {
      const found = connectRequest.openRequestBehindLogin('/connect/uid-1')
      answer('/connect/uid-1/api/interaction', {
        prompt: 'none',
        answer: 'allow',
        agentName: 'Claude'
      })

      expect(await found).toBeNull()
    })

    it('is nobody when Alexandria doesn’t answer', async () => {
      const found = connectRequest.openRequestBehindLogin('/connect/uid-1')
      http
        .expectOne('/connect/uid-1/api/interaction')
        .error(new ProgressEvent('error'))

      expect(await found).toBeNull()
    })
  })
})
