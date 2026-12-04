import {Component, computed, effect, inject, input} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {ConsentDecision} from '@alexandria/common/oauth'
import {Connection} from './connection'

@Component({
  selector: 'alx-connect-page',
  imports: [MatButton],
  template: `
    <main>
      @switch (state().step) {
        @case ('consent') {
          @if (consent(); as consent) {
            <h1>Connect {{ consent.agentName }}?</h1>
            <p>
              <strong>{{ consent.agentName }}</strong> wants to read and add to
              Alexandria as you. What it does is recorded under your Account and
              its name.
            </p>
            <p>
              After you decide, you are sent back to
              <strong>{{ consent.redirectHost }}</strong>.
            </p>
            <div class="actions">
              <button
                matButton="filled"
                type="button"
                (click)="decide('allow')"
              >
                Allow
              </button>
              <button
                matButton="outlined"
                type="button"
                (click)="decide('deny')"
              >
                Deny
              </button>
            </div>
          }
        }
        @case ('failed') {
          <h1>Connection not found</h1>
          <p>
            This connection expired or was started in another browser. Start
            connecting again from the Agent.
          </p>
        }
        @default {
          <h1>Connecting an Agent</h1>
          <p aria-live="polite">Just a moment…</p>
        }
      }
    </main>
  `,
  styles: `
    .actions {
      display: flex;
      gap: 1rem;
    }
  `,
})
export class ConnectPage {
  // The `oidc-provider` interaction ID, bound from the route.
  readonly uid = input.required<string>()
  private readonly connection = inject(Connection)
  protected readonly state = this.connection.state

  constructor() {
    effect(() => {
      void this.connection.start(this.uid())
    })
  }

  protected readonly consent = computed(() => {
    const state = this.state()
    return state.step === 'consent' ? state : null
  })

  protected decide(decision: ConsentDecision['decision']): void {
    void this.connection.decide(this.uid(), decision)
  }
}
