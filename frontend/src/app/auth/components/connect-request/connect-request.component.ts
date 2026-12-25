import {
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core'
import {NgTemplateOutlet} from '@angular/common'
import {MatButton} from '@angular/material/button'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {AgentNameService} from '../../services/agent-name.service'
import {ConnectRequestService} from '../../services/connect-request.service'
import {ConnectRequestProgressComponent} from '../connect-request-progress/connect-request-progress.component'
import {WarningSignComponent} from '../warning-sign/warning-sign.component'

const LONGEST_NAME_IN_FULL_HEADING = 40
// The bar with the buttons sticks to the phone's bottom edge only while it
// leaves most of the screen free.
const LARGEST_STICKY_SHARE_OF_HEIGHT = 0.4

@Component({
  selector: 'alx-connect-request',
  imports: [
    BuildingComponent,
    ConnectRequestProgressComponent,
    MatButton,
    NgTemplateOutlet,
    PageFocusDirective,
    WarningSignComponent
  ],
  templateUrl: './connect-request.component.html',
  styleUrl: './connect-request.component.scss',
  host: {
    // Every other state brings the frame of a screen outside the app along.
    '[class.alx-outside]': 'consent() !== null',
    '(window:resize)': 'measureAnswerBar()'
  }
})
export class ConnectRequestComponent {
  readonly interactionUid = input.required<string>()
  private readonly connectRequest = inject(ConnectRequestService)
  private readonly agentName = inject(AgentNameService)
  private readonly answerBar = viewChild<ElementRef<HTMLElement>>('answerBar')
  protected readonly state = this.connectRequest.state
  protected readonly answerBarTooTall = signal(false)

  constructor() {
    effect(() => {
      void this.connectRequest.start(this.interactionUid())
    })
    effect((onCleanup) => {
      const answerBar = this.answerBar()?.nativeElement
      if (answerBar === undefined) return
      const observer = new ResizeObserver(() => {
        this.measureAnswerBar()
      })
      observer.observe(answerBar)
      onCleanup(() => {
        observer.disconnect()
      })
    })
  }

  protected readonly consent = computed(() => {
    const state = this.state()
    return state.step === 'consent' ? state : null
  })

  protected readonly progress = computed(() => {
    const state = this.state()
    return state.step === 'consent' ? null : state
  })

  protected readonly nameDoubt = computed(() => {
    const consent = this.consent()
    return consent === null
      ? null
      : this.agentName.findDoubt(consent.agentName, consent.returnAddress)
  })

  // What a button's answer is about, as far as the page shows it.
  protected readonly describedBy = computed(() =>
    [
      ...(this.nameDoubt() === null ? [] : ['name-doubt']),
      'return-address',
      ...(this.consent()?.answerNotSent === true ? [] : ['summary'])
    ].join(' ')
  )

  // A longer name is left out of the button and the warning, which stay short.
  protected readonly nameFitsButton = computed(() =>
    this.agentName.fitsOnButton(this.consent()?.agentName ?? null)
  )

  protected readonly connectLabel = computed(() =>
    this.nameFitsButton()
      ? `Connect ${this.consent()?.agentName ?? ''}`
      : 'Connect this Agent'
  )

  protected readonly nameIsVeryLong = computed(
    () =>
      (this.consent()?.agentName?.length ?? 0) > LONGEST_NAME_IN_FULL_HEADING
  )

  // A website's address in three parts, so that its main domain can stand out.
  protected readonly websiteParts = computed(() => {
    const returnAddress = this.consent()?.returnAddress
    if (returnAddress?.kind !== 'website') return null
    const {address, mainDomain} = returnAddress
    const start = mainDomain === null ? -1 : address.lastIndexOf(mainDomain)
    if (mainDomain === null || start === -1) {
      return {subdomains: '', mainDomain: address, port: ''}
    }
    return {
      subdomains: address.slice(0, start),
      mainDomain,
      port: address.slice(start + mainDomain.length)
    }
  })

  protected decide(decision: ConsentChoice): void {
    void this.connectRequest.decide(this.interactionUid(), decision)
  }

  protected retry(): void {
    void this.connectRequest.start(this.interactionUid())
  }

  protected goBackAgain(): void {
    void this.connectRequest.goBackAgain()
  }

  protected openDestinationAgain(): void {
    this.connectRequest.openDestinationAgain()
  }

  protected measureAnswerBar(): void {
    const answerBar = this.answerBar()?.nativeElement
    if (answerBar === undefined) return
    this.answerBarTooTall.set(
      answerBar.offsetHeight >
        window.innerHeight * LARGEST_STICKY_SHARE_OF_HEIGHT
    )
  }
}
