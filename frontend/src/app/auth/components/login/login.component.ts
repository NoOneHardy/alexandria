import {Component, computed, effect, inject, input, signal} from '@angular/core'
import {
  type LoginReason,
  loginReasonSchema
} from '@alexandria/common/login-reason-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {holdWhilePressed} from '../../../shared/services/hold-while-pressed'
import type {IconName} from '../../../shared/models/icon-name'
import type {RequestBehindLogin} from '../../models/request-behind-login'
import {AgentNameService} from '../../services/agent-name.service'
import {ConnectRequestService} from '../../services/connect-request.service'
import {OutsideAppComponent} from '../outside-app/outside-app.component'

interface LoginMessage {
  text: string
  tone: 'note' | 'done' | 'failed'
  /** The Agent the sentence names after its `text`, and how it goes on. */
  agent?: {label: string; textAfter: string}
}

const TONE_ICONS: Record<LoginMessage['tone'], IconName> = {
  note: 'info',
  done: 'check',
  failed: 'warning'
}
const LOGIN_MESSAGES: Record<LoginReason, LoginMessage> = {
  expired: {
    text: 'You were logged out. Log in again to go back to where you were.',
    tone: 'note'
  },
  'logged-out': {text: 'You’re logged out.', tone: 'done'},
  cancelled: {
    text: 'You cancelled at GitHub. Nothing has changed.',
    tone: 'note'
  },
  'too-late': {
    text: 'That login took longer than 10 minutes, so it no longer counts. Log in again.',
    tone: 'failed'
  },
  'other-browser': {
    text: 'That login was started in another browser. Log in again here.',
    tone: 'failed'
  },
  'github-unreachable': {
    text: 'GitHub can’t be reached right now. Try again in a moment.',
    tone: 'failed'
  }
}

@Component({
  selector: 'alx-login',
  imports: [IconComponent, OutsideAppComponent, PageFocusDirective],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  // Both bound from the query string by withComponentInputBinding.
  readonly returnTo = input<string>()
  readonly reason = input<string>()
  private readonly connectRequest = inject(ConnectRequestService)
  private readonly agentNames = inject(AgentNameService)
  private readonly foundRequest = signal<RequestBehindLogin | null>(null)
  // It is found after the button is there, and shows above it.
  private readonly requestBehindLogin = holdWhilePressed(this.foundRequest)

  constructor() {
    effect((onCleanup) => {
      const returnTo = this.returnTo()
      let current = true
      onCleanup(() => {
        current = false
      })
      this.foundRequest.set(null)
      void this.connectRequest
        .openRequestBehindLogin(returnTo)
        .then((found) => {
          if (current) this.foundRequest.set(found)
        })
    })
  }

  protected readonly waitingAgent = computed(() => {
    const request = this.requestBehindLogin()
    return request?.state === 'waiting' ? request.agent : null
  })

  protected readonly waitingAgentDoubt = computed(() => {
    const agent = this.waitingAgent()
    return agent === null
      ? null
      : this.agentNames.findDoubt(agent.name, agent.returnAddress)
  })

  protected readonly waitingAgentPlace = computed(() => {
    const agent = this.waitingAgent()
    return agent === null
      ? ''
      : this.agentNames.describePlace(agent.returnAddress)
  })

  private readonly requestRanOutWithLogin = computed(() => {
    const request = this.requestBehindLogin()
    return request?.state === 'ran-out' &&
      this.reason() === loginReasonSchema.enum['too-late']
      ? request
      : null
  })

  // Anyone can write the address, so only a known reason gets a message, and
  // the message is never the address's own text.
  protected readonly message = computed((): LoginMessage | null => {
    const ranOut = this.requestRanOutWithLogin()
    if (ranOut !== null) return buildBothRanOutMessage(ranOut.agentLabel)
    const reason = loginReasonSchema.safeParse(this.reason())
    return reason.success ? LOGIN_MESSAGES[reason.data] : null
  })
  protected readonly toneIcons = TONE_ICONS
  protected readonly failed = computed(() => this.message()?.tone === 'failed')
  // A request that ran out is nowhere to go back to.
  protected readonly loginUrl = computed(
    () =>
      `/api/auth/login?returnTo=${encodeURIComponent(
        this.requestRanOutWithLogin() === null ? (this.returnTo() ?? '/') : '/'
      )}`
  )
}

// The login for a waiting Agent took so long that its request is gone too.
function buildBothRanOutMessage(agentLabel: string | null): LoginMessage {
  return agentLabel === null
    ? {
        text: 'That login took longer than 10 minutes, and the Agent’s request has run out too. Log in, then start again from the Agent.',
        tone: 'failed'
      }
    : {
        text: 'That login took longer than 10 minutes, and the request from',
        agent: {
          label: agentLabel,
          textAfter: 'has run out too. Log in, then start again from the Agent.'
        },
        tone: 'failed'
      }
}
