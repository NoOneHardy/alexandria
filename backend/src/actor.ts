/**
 * Who a request acts as: an Account, and the Agent acting for it when the
 * request came over MCP. Adapters resolve it once per request and pass it into
 * every module call.
 */
export interface Actor {
  accountId: string
  displayName: string
  agent: Agent | null
}

export interface Agent {
  clientId: string
  name: string
}
