import {LiveAnnouncer} from '@angular/cdk/a11y'
import {NgTemplateOutlet} from '@angular/common'
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {ConnectRequestOutcome} from '../../models/connect-request-outcome'
import type {ConnectRequestState} from '../../models/connect-request-state'
import {AgentNameService} from '../../services/agent-name.service'
import {OutsideAppComponent} from '../outside-app/outside-app.component'

type Progress = Exclude<ConnectRequestState, {step: 'consent'}>

const LONG_AFTER_MS = 3000
// As long as the authorization code in an app's link lasts.
const APP_LINK_LIFETIME_MS = 60_000
const SLOW_TO_LEAVE = 'It takes longer than usual. You can continue yourself.'

// What a tab that an app's own link left open says, by whether the app got
// access.
const TAB_LEFT_OPEN_TEXTS = {
  connected: {
    result: 'The app should be open again and finish connecting there.',
    hint: 'Did it not open? Open it again, or start again from the Agent.',
    hintOnceLinkRanOut:
      'Did it not open? Its link lasted 60 seconds and no longer works. Start again from the Agent.'
  },
  refused: {
    result: 'It got no access to Alexandria.',
    hint: 'The Agent waits for this answer. If it didn’t open, open it again.',
    // A refusal holds no code, so its link lasts.
    hintOnceLinkRanOut: null
  }
} as const

// A Connect Request outside its consent screen: while it opens, on its way
// back to the Agent, and once it is over.
@Component({
  selector: 'alx-connect-request-progress',
  imports: [
    MatButton,
    NgTemplateOutlet,
    OutsideAppComponent,
    PageFocusDirective,
    RouterLink
  ],
  templateUrl: './connect-request-progress.component.html',
  styleUrl: './connect-request-progress.component.scss'
})
export class ConnectRequestProgressComponent {
  readonly state = input.required<Progress>()
  readonly retried = output()
  readonly wentBackAgain = output()
  readonly destinationOpenedAgain = output()
  private readonly agentNames = inject(AgentNameService)
  private readonly liveAnnouncer = inject(LiveAnnouncer)
  protected readonly takesLong = signal(false)
  protected readonly appLinkRanOut = signal(false)

  constructor() {
    effect((onCleanup) => {
      const {takesLongAnnouncement, appLinkRunsOut} = this.deadlines()
      this.takesLong.set(false)
      this.appLinkRanOut.set(false)
      const timers = [
        ...(takesLongAnnouncement === undefined
          ? []
          : [
              setTimeout(() => {
                this.takesLong.set(true)
                if (takesLongAnnouncement !== null) {
                  void this.liveAnnouncer.announce(takesLongAnnouncement)
                }
              }, LONG_AFTER_MS)
            ]),
        ...(appLinkRunsOut
          ? [
              setTimeout(() => {
                this.appLinkRanOut.set(true)
              }, APP_LINK_LIFETIME_MS)
            ]
          : [])
      ]
      onCleanup(() => {
        timers.forEach(clearTimeout)
      })
    })
  }

  // What the state waits for. A new state starts every wait again.
  private readonly deadlines = computed(() => {
    const state = this.state()
    const toApp = state.step === 'leaving' && state.returnAddress.kind === 'app'
    return {
      // Undefined when nothing can take long; null when the page says so
      // itself, in the line a screen reader already follows.
      takesLongAnnouncement:
        state.step === 'loading'
          ? null
          : state.step === 'leaving' && !toApp
            ? SLOW_TO_LEAVE
            : undefined,
      appLinkRunsOut: toApp && state.outcome !== 'deny'
    }
  })

  // A screen where the person can't go on has a nearly empty street.
  protected readonly deadEnd = computed(
    () => !['loading', 'leaving'].includes(this.state().step)
  )

  protected readonly leaving = computed(() => {
    const state = this.state()
    return state.step === 'leaving' ? state : null
  })

  // The browser stays on this page when the Agent is an app with a link of its
  // own.
  protected readonly tabLeftOpen = computed(() => {
    const leaving = this.leaving()
    if (leaving?.returnAddress.kind !== 'app') return null
    const texts =
      TAB_LEFT_OPEN_TEXTS[leaving.outcome === 'deny' ? 'refused' : 'connected']
    const linkRanOut = this.appLinkRanOut() && texts.hintOnceLinkRanOut !== null
    return {
      result: texts.result,
      hint: linkRanOut ? texts.hintOnceLinkRanOut : texts.hint,
      reopenLabel: linkRanOut
        ? null
        : this.agentNames.fitsOnButton(leaving.agentName)
          ? `Open ${leaving.agentName} again`
          : 'Open the app again'
    }
  })

  protected readonly agent = computed(() => {
    const state = this.state()
    return 'agentName' in state ? this.agentNames.quote(state.agentName) : ''
  })

  protected readonly capitalisedAgent = computed(() => {
    const state = this.state()
    return 'agentName' in state
      ? this.agentNames.quoteAtSentenceStart(state.agentName)
      : ''
  })

  protected readonly heading = computed(() => {
    const state = this.state()
    switch (state.step) {
      case 'loading':
        return 'Opening the Connect Request'
      case 'unreachable':
        return 'Alexandria doesn’t answer'
      case 'answer-saved':
        return 'Your answer is saved'
      case 'answered':
        return 'You already answered this request'
      case 'ran-out':
      case 'no-longer-open':
        return 'This Connect Request is no longer open'
      case 'leaving':
        return this.headOutcome(state.outcome)
    }
  })

  protected readonly place = computed(() => {
    const state = this.state()
    return 'returnAddress' in state
      ? this.agentNames.describePlace(state.returnAddress)
      : ''
  })

  protected readonly continueLabel = computed(() =>
    this.leaving()?.returnAddress.kind === 'website'
      ? `Continue to ${this.place()}`
      : 'Continue to the Agent'
  )

  private headOutcome(outcome: ConnectRequestOutcome): string {
    switch (outcome) {
      case 'already':
        return `${this.capitalisedAgent()} is already connected`
      case 'allow':
        return `You allowed ${this.agent()}`
      case 'deny':
        return `${this.capitalisedAgent()} was not connected`
    }
  }
}
