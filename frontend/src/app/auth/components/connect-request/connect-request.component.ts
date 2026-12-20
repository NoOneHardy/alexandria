import {Component, computed, effect, inject, input} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {ConnectRequestService} from '../../services/connect-request.service'

@Component({
  selector: 'alx-connect-request',
  imports: [MatButton, PageFocusDirective],
  templateUrl: './connect-request.component.html',
  styleUrl: './connect-request.component.scss'
})
export class ConnectRequestComponent {
  readonly interactionUid = input.required<string>()
  private readonly connectRequest = inject(ConnectRequestService)
  protected readonly state = this.connectRequest.state

  constructor() {
    effect(() => {
      void this.connectRequest.start(this.interactionUid())
    })
  }

  protected readonly consent = computed(() => {
    const state = this.state()
    return state.step === 'consent' ? state : null
  })

  protected decide(decision: ConsentChoice): void {
    void this.connectRequest.decide(this.interactionUid(), decision)
  }
}
