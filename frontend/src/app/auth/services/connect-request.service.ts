import {HttpClient} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import {connectInteractionSchema} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import {firstValueFrom} from 'rxjs'
import {NavigationService} from '../../shared/services/navigation.service'
import type {ConnectRequestState} from '../models/connect-request-state'

@Injectable({providedIn: 'root'})
export class ConnectRequestService {
  private readonly http = inject(HttpClient)
  private readonly navigation = inject(NavigationService)
  private readonly writableState = signal<ConnectRequestState>({
    step: 'loading'
  })
  readonly state = this.writableState.asReadonly()

  async start(interactionUid: string): Promise<void> {
    this.writableState.set({step: 'loading'})
    try {
      const interaction = connectInteractionSchema.parse(
        await firstValueFrom(
          this.http.get(`${buildApiPath(interactionUid)}/interaction`)
        )
      )
      if (interaction.prompt === 'consent') {
        this.writableState.set({
          step: 'consent',
          agentName: interaction.agentName,
          redirectHost: interaction.redirectHost
        })
        return
      }
      await this.leaveThrough(`${buildApiPath(interactionUid)}/login`, null)
    } catch {
      this.writableState.set({step: 'failed'})
    }
  }

  async decide(interactionUid: string, decision: ConsentChoice): Promise<void> {
    try {
      await this.leaveThrough(`${buildApiPath(interactionUid)}/consent`, {
        decision
      })
    } catch {
      this.writableState.set({step: 'failed'})
    }
  }

  private async leaveThrough(url: string, body: object | null): Promise<void> {
    const {redirectTo} = connectRedirectSchema.parse(
      await firstValueFrom(this.http.post(url, body))
    )
    this.writableState.set({step: 'leaving'})
    this.navigation.navigate(redirectTo)
  }
}

function buildApiPath(interactionUid: string): string {
  return `/connect/${encodeURIComponent(interactionUid)}/api`
}
