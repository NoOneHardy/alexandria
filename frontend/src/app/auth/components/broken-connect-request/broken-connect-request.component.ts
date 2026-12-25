import {Component, computed, inject, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import type {BrokenConnectRequest} from '@alexandria/common/broken-connect-request-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {AgentNameService} from '../../services/agent-name.service'
import {BrokenConnectRequestService} from '../../services/broken-connect-request.service'
import {ConnectRequestProgressComponent} from '../connect-request-progress/connect-request-progress.component'
import {CopyButtonComponent} from '../../../shared/components/copy-button/copy-button.component'
import {OutsideAppComponent} from '../outside-app/outside-app.component'

interface Detail {
  name: string
  value: string
}

const ISO_TIMESTAMP = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/
const NOTHING_KNOWN =
  'Alexandria no longer knows what went wrong. Nothing has been connected. Start again from the Agent.'
// What went wrong and what the person can do, by the kind of request. The
// wrong return address names the Agent, so its first sentence is built.
const TEXTS = {
  'unknown-agent': {
    explanation:
      'Alexandria doesn’t know this Agent. It may have been registered before and been removed since.',
    advice:
      'remove Alexandria from the Agent’s settings and add it again. If that doesn’t help, paste the details into the Agent.'
  },
  'wrong-return-address': {
    explanation: 'wants to send you back to an address it didn’t register.',
    advice:
      'if you started this yourself, paste the details into the Agent. If you came here through a link, close this tab.'
  },
  other: {
    explanation: 'Alexandria can’t work with what the Agent asked for.',
    advice:
      'start again from the Agent. If that doesn’t help, paste the details into the Agent.'
  }
} as const

// A Connect Request that can't go back to its Agent. Everything it shows of
// the request comes from the Agent, so it is only ever bound as text.
@Component({
  selector: 'alx-broken-connect-request',
  imports: [
    ConnectRequestProgressComponent,
    CopyButtonComponent,
    MatButton,
    OutsideAppComponent,
    PageFocusDirective,
    RouterLink
  ],
  templateUrl: './broken-connect-request.component.html',
  styleUrl: './broken-connect-request.component.scss'
})
export class BrokenConnectRequestComponent {
  private readonly brokenRequests = inject(BrokenConnectRequestService)
  private readonly agentNames = inject(AgentNameService)
  // Undefined until the server answered. It comes from the request itself,
  // never from this page's address, which anyone could write.
  protected readonly brokenRequest = signal<
    BrokenConnectRequest | null | undefined
  >(undefined)
  protected readonly nothingKnown = NOTHING_KNOWN

  constructor() {
    void this.loadBrokenRequest()
  }

  // Null for a request that is no longer open, which has a screen of its own.
  protected readonly texts = computed(() => {
    const request = this.brokenRequest()
    if (request == null || request.kind === 'no-longer-open') return null
    const {explanation, advice} = TEXTS[request.kind]
    const isWrongAddress = request.kind === 'wrong-return-address'
    return {
      explanation: isWrongAddress
        ? `${this.agentNames.quoteAtSentenceStart(request.agentName)} ${explanation}`
        : explanation,
      advice,
      askedAddress: isWrongAddress ? request.returnAddress : null,
      nameItChose: isWrongAddress ? request.agentName : null
    }
  })

  protected readonly details = computed((): Detail[] => {
    const request = this.brokenRequest()
    if (request == null) return []
    const [, day, time] = ISO_TIMESTAMP.exec(request.time) ?? []
    return [
      {name: 'Error', value: request.error},
      ...listDetailIfSet('Description', request.description),
      ...listDetailIfSet('Return address', request.returnAddress),
      {
        name: 'Agent',
        value: request.agentKnown
          ? (request.agentName ?? 'without a name')
          : 'not known'
      },
      {
        name: 'Time',
        value:
          day === undefined || time === undefined
            ? request.time
            : `${day} ${time} UTC`
      }
    ]
  })

  protected readonly detailsToCopy = computed(() =>
    this.details()
      .map(({name, value}) => `${name}: ${value}`)
      .join('\n')
  )

  private async loadBrokenRequest(): Promise<void> {
    try {
      this.brokenRequest.set(await this.brokenRequests.load())
    } catch {
      // The page still says that nothing was connected, only without details.
      this.brokenRequest.set(null)
    }
  }
}

function listDetailIfSet(name: string, value: string | null): Detail[] {
  return value === null ? [] : [{name, value}]
}
