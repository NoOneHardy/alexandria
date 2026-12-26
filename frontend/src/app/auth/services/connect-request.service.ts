import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {DOCUMENT, Injectable, inject, signal} from '@angular/core'
import {Router} from '@angular/router'
import {
  type ConnectInteraction,
  connectInteractionSchema
} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import {connectResumeSchema} from '@alexandria/common/connect-resume-schema'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import {firstValueFrom} from 'rxjs'
import {NavigationService} from '../../shared/services/navigation.service'
import type {ConnectRequestOutcome} from '../models/connect-request-outcome'
import type {ConnectRequestState} from '../models/connect-request-state'
import type {RequestBehindLogin} from '../models/request-behind-login'
import {AgentLabelService} from './agent-label.service'
import {AgentNameService} from './agent-name.service'

// The server's answer to a Connect Request it no longer knows.
const CONNECT_REQUEST_GONE_STATUS = 400
// Under it the server takes up a request again once its question is answered.
const OAUTH_PATH_PREFIX = '/oauth/'
const CONNECT_PAGE_PATH = /^\/connect\/([^/?#]+)$/
// An Agent's address is opened by this page, so it must not be one that runs
// as a script of Alexandria.
const SCRIPT_PROTOCOLS = ['javascript:', 'data:', 'vbscript:', 'blob:']

interface AskingAgent {
  agentName: string | null
  returnAddress: ConnectReturnAddress
}

// An answer that reached the server, and where the request goes on from it.
interface SavedAnswer {
  interactionUid: string
  resumeUrl: string
  state: Extract<ConnectRequestState, {step: 'answer-saved'}>
}

@Injectable({providedIn: 'root'})
export class ConnectRequestService {
  private readonly http = inject(HttpClient)
  private readonly navigation = inject(NavigationService)
  private readonly router = inject(Router)
  private readonly agentNames = inject(AgentNameService)
  private readonly agentLabels = inject(AgentLabelService)
  private readonly origin = inject(DOCUMENT).location.origin
  private readonly writableState = signal<ConnectRequestState>({
    step: 'loading'
  })
  private savedAnswer: SavedAnswer | null = null
  readonly state = this.writableState.asReadonly()

  async start(interactionUid: string): Promise<void> {
    const loading: ConnectRequestState = {step: 'loading'}
    this.writableState.set(loading)
    try {
      const interaction = await this.fetchInteraction(interactionUid)
      // Another Connect Request may have been opened since.
      if (this.writableState() !== loading) return
      switch (interaction.prompt) {
        case 'consent':
          this.writableState.set({
            step: 'consent',
            sending: null,
            answerNotSent: false,
            agentName: interaction.agentName,
            accountName: interaction.accountName,
            returnAddress: interaction.returnAddress
          })
          return
        case 'none':
          this.writableState.set(buildAnsweredState(interaction))
          return
        case 'login': {
          const next = await this.postForRedirect(
            `${buildApiPath(interactionUid)}/login`,
            null
          )
          if (this.writableState() !== loading) return
          // The server names its own addresses with or without its origin.
          const {origin, pathname, search} = new URL(next, this.origin)
          if (origin !== this.origin) {
            throw new Error('The server sends the login to another site')
          }
          if (pathname.startsWith(OAUTH_PATH_PREFIX)) {
            await this.resumeAndLeave(next, interaction, null, loading)
          } else {
            // Nobody is logged in, so the login page comes first. It replaces
            // this page, so that Back leads to the Agent and not here again.
            await this.router.navigateByUrl(pathname + search, {
              replaceUrl: true
            })
          }
        }
      }
    } catch (error) {
      if (this.writableState() !== loading) return
      this.writableState.set({
        step: isGone(error) ? 'no-longer-open' : 'unreachable'
      })
    }
  }

  async decide(interactionUid: string, decision: ConsentChoice): Promise<void> {
    const consent = this.writableState()
    if (consent.step !== 'consent' || consent.sending !== null) return
    const sending: ConnectRequestState = {
      ...consent,
      sending: decision,
      answerNotSent: false
    }
    this.writableState.set(sending)
    let resumeUrl
    try {
      resumeUrl = await this.postForRedirect(
        `${buildApiPath(interactionUid)}/consent`,
        {decision}
      )
    } catch (error) {
      // Another Connect Request may have been opened since.
      if (this.writableState() !== sending) return
      if (!isGone(error)) {
        // An answer that never arrived can be sent again.
        this.writableState.set({...consent, sending: null, answerNotSent: true})
        return
      }
      const whyGone = await this.findWhyGone(interactionUid, consent.agentName)
      if (this.writableState() === sending) this.writableState.set(whyGone)
      return
    }
    if (this.writableState() !== sending) return
    // From here on the answer stands, so only going back can be tried again.
    this.savedAnswer = {
      interactionUid,
      resumeUrl,
      state: {
        step: 'answer-saved',
        answer: decision,
        agentName: consent.agentName,
        returnAddress: consent.returnAddress,
        retrying: false
      }
    }
    await this.goBack(this.savedAnswer, sending)
  }

  /** Tries the way back to the Agent again, after an answer that was saved. */
  async goBackAgain(): Promise<void> {
    const saved = this.savedAnswer
    const shown = this.writableState()
    if (saved === null || shown.step !== 'answer-saved' || shown.retrying) {
      return
    }
    const retrying: ConnectRequestState = {...saved.state, retrying: true}
    this.writableState.set(retrying)
    await this.goBack(saved, retrying)
  }

  /** Opens the Agent's address with the answer in it once more. */
  openDestinationAgain(): void {
    const leaving = this.writableState()
    if (leaving.step === 'leaving') {
      this.navigation.navigate(leaving.destination)
    }
  }

  /**
   * The Connect Request the login page leads back to, or null when the page
   * leads elsewhere or nothing is known. Remembers a waiting Agent, so that it
   * can still be named once its request ran out.
   */
  async openRequestBehindLogin(
    returnTo: string | undefined
  ): Promise<RequestBehindLogin | null> {
    const [connectPagePath, interactionUid] =
      CONNECT_PAGE_PATH.exec(returnTo ?? '') ?? []
    if (connectPagePath === undefined || interactionUid === undefined) {
      return null
    }
    try {
      const interaction = await this.fetchInteraction(
        decodeURIComponent(interactionUid)
      )
      if (interaction.prompt === 'none') return null
      const {agentName: name, returnAddress} = interaction
      this.agentLabels.remember(connectPagePath, this.agentNames.quote(name))
      return {state: 'waiting', agent: {name, returnAddress}}
    } catch (error) {
      return isGone(error)
        ? {state: 'ran-out', agentLabel: this.agentLabels.find(connectPagePath)}
        : null
    }
  }

  // `shown` is the state this try started from: once another one is shown,
  // its result no longer counts.
  private async goBack(
    saved: SavedAnswer,
    shown: ConnectRequestState
  ): Promise<void> {
    try {
      await this.resumeAndLeave(
        saved.resumeUrl,
        saved.state,
        saved.state.answer,
        shown
      )
    } catch (error) {
      if (this.writableState() !== shown) return
      if (!isGone(error)) {
        // A new object, so that the page says again that it didn't work.
        this.writableState.set({...saved.state})
        return
      }
      const whyGone = await this.findWhyGone(
        saved.interactionUid,
        saved.state.agentName
      )
      if (this.writableState() === shown) this.writableState.set(whyGone)
    }
  }

  // Asks the server where the request goes next, instead of following it
  // there: the page says where the browser is going, and can open an app's
  // own link again.
  private async resumeAndLeave(
    resumeUrl: string,
    agent: AskingAgent,
    decision: ConsentChoice | null,
    shown: ConnectRequestState
  ): Promise<void> {
    const {redirectTo, outcome} = connectResumeSchema.parse(
      await firstValueFrom(this.http.get(resumeUrl))
    )
    if (this.writableState() !== shown) return
    if (outcome === 'asks') {
      if (!redirectTo.startsWith('/') || redirectTo.startsWith('//')) {
        throw new Error('The next question is not on a page of Alexandria')
      }
      await this.router.navigateByUrl(redirectTo, {replaceUrl: true})
      return
    }
    if (SCRIPT_PROTOCOLS.includes(new URL(redirectTo).protocol)) {
      throw new Error('The Agent asks for an address that would run a script')
    }
    this.writableState.set({
      step: 'leaving',
      outcome: findOutcome(decision, outcome),
      agentName: agent.agentName,
      returnAddress: agent.returnAddress,
      destination: redirectTo
    })
    this.navigation.navigate(redirectTo)
  }

  // The answer met a request that is gone: answered in another tab, or run
  // out while its consent screen was open.
  private async findWhyGone(
    interactionUid: string,
    agentName: string | null
  ): Promise<ConnectRequestState> {
    try {
      const interaction = await this.fetchInteraction(interactionUid)
      if (interaction.prompt === 'none') return buildAnsweredState(interaction)
    } catch {
      // Whatever went wrong, the consent screen saw the request run out.
    }
    return {step: 'ran-out', agentName}
  }

  private async fetchInteraction(
    interactionUid: string
  ): Promise<ConnectInteraction> {
    return connectInteractionSchema.parse(
      await firstValueFrom(
        this.http.get(`${buildApiPath(interactionUid)}/interaction`)
      )
    )
  }

  private async postForRedirect(
    url: string,
    body: object | null
  ): Promise<string> {
    return connectRedirectSchema.parse(
      await firstValueFrom(this.http.post(url, body))
    ).redirectTo
  }
}

// What the person answered counts, and what the server did with it. Nothing
// is read from the Agent's address, which the Agent writes.
function findOutcome(
  decision: ConsentChoice | null,
  resumeOutcome: 'connected' | 'refused'
): ConnectRequestOutcome {
  if (decision === 'deny' || resumeOutcome === 'refused') return 'deny'
  return decision === null ? 'already' : 'allow'
}

function buildAnsweredState(
  interaction: Extract<ConnectInteraction, {prompt: 'none'}>
): ConnectRequestState {
  return {
    step: 'answered',
    answer: interaction.answer,
    agentName: interaction.agentName
  }
}

function buildApiPath(interactionUid: string): string {
  return `/connect/${encodeURIComponent(interactionUid)}/api`
}

function isGone(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    error.status === CONNECT_REQUEST_GONE_STATUS
  )
}
