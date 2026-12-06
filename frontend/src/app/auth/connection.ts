import {HttpClient} from '@angular/common/http'
import {DOCUMENT, Injectable, inject, signal} from '@angular/core'
import {
  type ConnectInteraction,
  type ConsentDecision,
  connectInteractionSchema,
  connectRedirectSchema
} from '@alexandria/common/oauth'
import {firstValueFrom} from 'rxjs'

export type ConnectionState =
  | {step: 'loading'}
  | ({step: 'consent'} & Omit<
      Extract<ConnectInteraction, {prompt: 'consent'}>,
      'prompt'
    >)
  | {step: 'leaving'}
  | {step: 'failed'}

@Injectable({providedIn: 'root'})
export class Navigation {
  private readonly document = inject(DOCUMENT)

  navigate(url: string): void {
    this.document.location.assign(url)
  }
}

@Injectable({providedIn: 'root'})
export class Connection {
  private readonly http = inject(HttpClient)
  private readonly navigation = inject(Navigation)
  private readonly current = signal<ConnectionState>({step: 'loading'})
  readonly state = this.current.asReadonly()

  async start(uid: string): Promise<void> {
    this.current.set({step: 'loading'})
    try {
      const interaction = connectInteractionSchema.parse(
        await firstValueFrom(this.http.get(`${buildApiPath(uid)}/interaction`))
      )
      if (interaction.prompt === 'consent') {
        this.current.set({
          step: 'consent',
          agentName: interaction.agentName,
          redirectHost: interaction.redirectHost
        })
        return
      }
      await this.leaveThrough(`${buildApiPath(uid)}/login`, null)
    } catch {
      this.current.set({step: 'failed'})
    }
  }

  async decide(
    uid: string,
    decision: ConsentDecision['decision']
  ): Promise<void> {
    try {
      await this.leaveThrough(`${buildApiPath(uid)}/consent`, {decision})
    } catch {
      this.current.set({step: 'failed'})
    }
  }

  private async leaveThrough(url: string, body: object | null): Promise<void> {
    const {redirectTo} = connectRedirectSchema.parse(
      await firstValueFrom(this.http.post(url, body))
    )
    this.current.set({step: 'leaving'})
    this.navigation.navigate(redirectTo)
  }
}

function buildApiPath(uid: string): string {
  return `/connect/${encodeURIComponent(uid)}/api`
}
