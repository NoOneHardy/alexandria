import type {BrokenConnectRequest} from '@alexandria/common/broken-connect-request-schema'

// Everything here comes from the Agent and travels in a cookie, so it is cut
// to what a person would read.
const LONGEST_VALUE = 200

interface RefusedAuthorization {
  error: string
  description: string | undefined
  // The request ran out or belongs to another browser.
  sessionNotFound: boolean
  // Undefined when the request names no Agent that is registered.
  agentName: string | null | undefined
  redirectUri: unknown
}

// What the page for a Connect Request that can't go back to the Agent shows.
// It takes only these values: no code, token, state or client ID.
export function describeBrokenConnectRequest({
  error,
  description,
  sessionNotFound,
  agentName,
  redirectUri
}: RefusedAuthorization): BrokenConnectRequest {
  return {
    kind: findKind(error, sessionNotFound),
    error: shorten(error),
    description: description === undefined ? null : shorten(description),
    agentKnown: agentName !== undefined,
    agentName: agentName == null ? null : shorten(agentName),
    returnAddress:
      typeof redirectUri === 'string' && redirectUri !== ''
        ? shorten(dropSecrets(redirectUri))
        : null,
    time: new Date().toISOString()
  }
}

function findKind(
  error: string,
  sessionNotFound: boolean
): BrokenConnectRequest['kind'] {
  if (sessionNotFound) return 'no-longer-open'
  if (error === 'invalid_client') return 'unknown-agent'
  if (error === 'invalid_redirect_uri') return 'wrong-return-address'
  return 'other'
}

// What follows the path may hold a code or a token, and what stands before
// the host a user name and a password. Not parsed as a URL, which would
// rewrite what the Agent sent.
function dropSecrets(address: string): string {
  return address
    .replace(/[?#].*$/s, '')
    .replace(/^([a-z][a-z\d+.-]*:\/\/)[^/]*@/i, '$1')
}

function shorten(value: string): string {
  return value.length <= LONGEST_VALUE
    ? value
    : `${value.slice(0, LONGEST_VALUE)}…`
}
