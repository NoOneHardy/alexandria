import {IncomingMessage} from 'node:http'
import {MCP_SCOPE} from './mcp-scope.ts'

// oidc-provider's own limit for a request body. A larger body is passed on
// as read, and oidc-provider refuses it.
const BODY_LIMIT = 56 * 1024

// Every client gets these whatever it registers: the `mcp` scope of the /mcp
// resource, and refresh tokens (`offline_access`). oidc-provider checks a
// registered scope only against its OpenID scopes, which include neither, so a
// client asking for one would be refused.
const IMPLIED_SCOPES = new Set([MCP_SCOPE, 'offline_access'])

/**
 * The client registration request `req` with the scopes every client gets
 * taken out of its `scope` metadata, and `scope` left out when none remain.
 * Reads `req`'s body: serve the returned request in its place.
 */
export async function dropImpliedClientScopes(
  req: IncomingMessage
): Promise<IncomingMessage> {
  const chunks: Buffer[] = []
  let received = 0
  // Left undestroyed when the limit stops the reading early, so the response
  // still reaches the client.
  for await (const chunk of req.iterator({destroyOnReturn: false})) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
    chunks.push(buffer)
    received += buffer.length
    if (received > BODY_LIMIT) break
  }
  const body = Buffer.concat(chunks)
  if (received > BODY_LIMIT) return replayRequest(req, body, req.headers)

  const rewritten = rewriteScope(body)
  if (rewritten === undefined) return replayRequest(req, body, req.headers)
  const headers = {...req.headers, 'content-length': String(rewritten.length)}
  delete headers['transfer-encoding']
  return replayRequest(req, rewritten, headers)
}

function rewriteScope(body: Buffer): Buffer | undefined {
  let metadata: unknown
  try {
    metadata = JSON.parse(body.toString('utf8'))
  } catch {
    return undefined
  }
  if (
    typeof metadata !== 'object' ||
    metadata === null ||
    Array.isArray(metadata) ||
    !('scope' in metadata) ||
    typeof metadata.scope !== 'string'
  ) {
    return undefined
  }
  const {scope, ...rest} = metadata
  const remaining = scope
    .split(' ')
    .filter((value) => !IMPLIED_SCOPES.has(value))
  return Buffer.from(
    JSON.stringify(
      remaining.length === 0 ? rest : {...rest, scope: remaining.join(' ')}
    )
  )
}

function replayRequest(
  req: IncomingMessage,
  body: Buffer,
  headers: IncomingMessage['headers']
): IncomingMessage {
  const replay = new IncomingMessage(req.socket)
  replay.method = req.method
  replay.url = req.url
  replay.httpVersion = req.httpVersion
  replay.httpVersionMajor = req.httpVersionMajor
  replay.httpVersionMinor = req.httpVersionMinor
  replay.headers = headers
  // Its whole body is here, so ending doesn't count as an abort, which would
  // destroy the connection's socket.
  replay.complete = true
  replay.push(body)
  replay.push(null)
  return replay
}
