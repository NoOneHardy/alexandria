import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import type {WaitingAgent} from '../../models/waiting-agent'
import {LoginComponent} from './login.component'

interface Login {
  message: Signal<{
    text: string
    tone: string
    agent?: {label: string; textAfter: string}
  } | null>
  failed: Signal<boolean>
  loginUrl: Signal<string>
  waitingAgent: Signal<WaitingAgent | null>
  waitingAgentDoubt: Signal<string | null>
  waitingAgentPlace: Signal<string>
}

const TOO_LATE =
  'That login took longer than 10 minutes, so it no longer counts. Log in again.'

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>
  let login: Login

  function openLogin(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    fixture = TestBed.createComponent(LoginComponent)
    login = fixture.componentInstance as unknown as Login
  }

  // GitHub leads back with a new page load, which keeps only the tab's storage.
  function openLoginAgain(): void {
    TestBed.resetTestingModule()
    openLogin()
  }

  beforeEach(() => {
    sessionStorage.clear()
    openLogin()
  })

  it('gives no reason on a first visit', () => {
    expect(login.message()).toBeNull()
    expect(login.failed()).toBe(false)
  })

  it.each([
    [
      'expired',
      'You were logged out. Log in again to go back to where you were.',
      'note'
    ],
    ['logged-out', 'You’re logged out.', 'done'],
    ['cancelled', 'You cancelled at GitHub. Nothing has changed.', 'note']
  ])('says quietly why the person is there: %s', (reason, text, tone) => {
    fixture.componentRef.setInput('reason', reason)

    expect(login.message()).toEqual({text, tone})
    expect(login.failed()).toBe(false)
  })

  it.each([
    [
      'too-late',
      'That login took longer than 10 minutes, so it no longer counts. Log in again.'
    ],
    [
      'other-browser',
      'That login was started in another browser. Log in again here.'
    ],
    [
      'github-unreachable',
      'GitHub can’t be reached right now. Try again in a moment.'
    ]
  ])('says why a login failed: %s', (reason, text) => {
    fixture.componentRef.setInput('reason', reason)

    expect(login.message()).toEqual({text, tone: 'failed'})
    expect(login.failed()).toBe(true)
  })

  it.each(['Call 555 to log in', '<b>hacked</b>', 'toString', ''])(
    'shows no text that the address made up: %j',
    (reason) => {
      fixture.componentRef.setInput('reason', reason)

      expect(login.message()).toBeNull()
    }
  )

  it('starts a login that leads back to the page the person asked for', () => {
    fixture.componentRef.setInput('returnTo', '/ideas/42?view=notes')

    expect(login.loginUrl()).toBe(
      '/api/auth/login?returnTo=%2Fideas%2F42%3Fview%3Dnotes'
    )
  })

  describe('for a waiting Agent', () => {
    async function answerInteraction(
      body: object,
      status = 200,
      interactionUid = 'uid-1'
    ): Promise<void> {
      TestBed.tick()
      flushResponse(
        TestBed.inject(HttpTestingController).expectOne(
          `/connect/${interactionUid}/api/interaction`
        ),
        body,
        status
      )
      await vi.waitFor(() => {
        TestBed.tick()
      })
      await Promise.resolve()
    }

    async function waitFor(
      agentName: string | null,
      returnAddress: object
    ): Promise<void> {
      fixture.componentRef.setInput('returnTo', '/connect/uid-1')
      await answerInteraction({prompt: 'login', agentName, returnAddress})
    }

    it('asks for no Agent when the page leads back into the app', () => {
      fixture.componentRef.setInput('returnTo', '/ideas/42')
      TestBed.tick()

      TestBed.inject(HttpTestingController).verify()
      expect(login.waitingAgent()).toBeNull()
    })

    it('names the Agent and where it comes from, quietly while the two fit', async () => {
      await waitFor('Claude', {
        kind: 'website',
        address: 'app.claude.ai',
        mainDomain: 'claude.ai'
      })

      expect(login.waitingAgent()?.name).toBe('Claude')
      expect(login.waitingAgentPlace()).toBe('claude.ai')
      expect(login.waitingAgentDoubt()).toBeNull()
    })

    it('names the Agent only once a press that began before is over', async () => {
      expect(login.waitingAgent()).toBeNull()
      document.dispatchEvent(new PointerEvent('pointerdown'))
      await waitFor('Claude', {
        kind: 'website',
        address: 'app.claude.ai',
        mainDomain: 'claude.ai'
      })
      expect(login.waitingAgent()).toBeNull()

      document.dispatchEvent(new PointerEvent('pointerup'))

      await expect.poll(() => login.waitingAgent()?.name).toBe('Claude')
    })

    it('marks an Agent whose name doesn’t fit its address', async () => {
      await waitFor('Claude', {
        kind: 'website',
        address: 'claude-ai.login-helper.example',
        mainDomain: 'login-helper.example'
      })

      expect(login.waitingAgentPlace()).toBe('login-helper.example')
      expect(login.waitingAgentDoubt()).toBe('does-not-fit')
    })

    it('marks an Agent without a name', async () => {
      await waitFor(null, {
        kind: 'device',
        address: '127.0.0.1:53124',
        mainDomain: null
      })

      expect(login.waitingAgent()?.name).toBeNull()
      expect(login.waitingAgentPlace()).toBe('this device')
      expect(login.waitingAgentDoubt()).toBe('no-name')
    })

    it('keeps the Agent waiting beside the reason when the person cancels at GitHub', async () => {
      fixture.componentRef.setInput('reason', 'cancelled')
      await waitFor('Claude', {
        kind: 'website',
        address: 'claude.ai',
        mainDomain: 'claude.ai'
      })

      expect(login.waitingAgent()?.name).toBe('Claude')
      expect(login.message()?.text).toBe(
        'You cancelled at GitHub. Nothing has changed.'
      )
      expect(login.loginUrl()).toBe(
        '/api/auth/login?returnTo=%2Fconnect%2Fuid-1'
      )
    })

    it('says that login and request both ran out, and no longer leads back to the request', async () => {
      fixture.componentRef.setInput('reason', 'too-late')
      fixture.componentRef.setInput('returnTo', '/connect/uid-1')
      await answerInteraction({title: 'Authorization not found'}, 400)

      expect(login.waitingAgent()).toBeNull()
      expect(login.message()).toEqual({
        text: 'That login took longer than 10 minutes, and the Agent’s request has run out too. Log in, then start again from the Agent.',
        tone: 'failed'
      })
      expect(login.failed()).toBe(true)
      expect(login.loginUrl()).toBe('/api/auth/login?returnTo=%2F')
    })

    it.each([
      ['Claude', '“Claude”'],
      [null, 'Unnamed Agent']
    ])(
      'names the Agent %j whose request ran out with the login',
      async (agentName, named) => {
        await waitFor(agentName, {
          kind: 'website',
          address: 'claude.ai',
          mainDomain: 'claude.ai'
        })
        expect(login.message()).toBeNull()

        openLoginAgain()
        fixture.componentRef.setInput('reason', 'too-late')
        fixture.componentRef.setInput('returnTo', '/connect/uid-1')
        await answerInteraction({title: 'Authorization not found'}, 400)

        expect(login.message()).toEqual({
          text: 'That login took longer than 10 minutes, and the request from',
          agent: {
            label: named,
            textAfter:
              'has run out too. Log in, then start again from the Agent.'
          },
          tone: 'failed'
        })
        expect(login.failed()).toBe(true)
        expect(login.loginUrl()).toBe('/api/auth/login?returnTo=%2F')
      }
    )

    it('names no Agent of another request than the one that ran out', async () => {
      await waitFor('Claude', {
        kind: 'website',
        address: 'claude.ai',
        mainDomain: 'claude.ai'
      })

      openLoginAgain()
      fixture.componentRef.setInput('reason', 'too-late')
      fixture.componentRef.setInput('returnTo', '/connect/uid-2')
      await answerInteraction({title: 'Authorization not found'}, 400, 'uid-2')

      expect(login.message()?.agent).toBeUndefined()
      expect(login.message()?.text).toContain('the Agent’s request has run out')
    })

    it('only says that the login ran out while the request is still open', async () => {
      fixture.componentRef.setInput('reason', 'too-late')
      await waitFor('Claude', {
        kind: 'website',
        address: 'claude.ai',
        mainDomain: 'claude.ai'
      })

      expect(login.message()?.text).toBe(TOO_LATE)
      expect(login.loginUrl()).toBe(
        '/api/auth/login?returnTo=%2Fconnect%2Fuid-1'
      )
    })

    it('says nothing of a request that is gone unless the login ran out', async () => {
      fixture.componentRef.setInput('reason', 'cancelled')
      fixture.componentRef.setInput('returnTo', '/connect/uid-1')
      await answerInteraction({title: 'Authorization not found'}, 400)

      expect(login.message()?.text).toBe(
        'You cancelled at GitHub. Nothing has changed.'
      )
      expect(login.loginUrl()).toBe(
        '/api/auth/login?returnTo=%2Fconnect%2Fuid-1'
      )
    })
  })
})
