import {DOCUMENT, inject, Injectable} from '@angular/core'

const AGENT_LABEL_STORAGE_PREFIX = 'alexandria-agent-label:'

/**
 * Remembers for the browser tab how a sentence names the Agent of a Connect
 * Request, because the server forgets that once the request ran out.
 */
@Injectable({providedIn: 'root'})
export class AgentLabelService {
  private readonly storage = inject(DOCUMENT).defaultView?.sessionStorage

  remember(connectPagePath: string, agentLabel: string): void {
    this.storage?.setItem(
      AGENT_LABEL_STORAGE_PREFIX + connectPagePath,
      agentLabel
    )
  }

  find(connectPagePath: string): string | null {
    return (
      this.storage?.getItem(AGENT_LABEL_STORAGE_PREFIX + connectPagePath) ??
      null
    )
  }
}
