import {IncomingMessage} from 'node:http'
import {z} from 'zod'
import {MCP_SCOPE} from './mcp-scope.ts'

// oidc-provider's own limit for a request body. A larger body is passed on
// as read, and oidc-provider refuses it.
const BODY_LIMIT = 56 * 1024

// Every client gets these whatever it registers: the `mcp` scope of the /mcp
// resource, and refresh tokens (`offline_access`). oidc-provider checks a
// registered scope only against its OpenID scopes, which include neither, so a
// client asking for one would be refused.
const IMPLIED_SCOPES = new Set([MCP_SCOPE, 'offline_access'])

const scopedMetadataSchema = z.looseObject({scope: z.string()})

// Reads `req`'s body, so the returned request is served in its place. What
// the client sent comes back too, for logging, when its body parses.
export async function dropImpliedClientScopes(req: IncomingMessage): Promise<{
  replayedRequest: IncomingMessage
  sentMetadata: unknown
}> {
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
  if (received > BODY_LIMIT) {
    return {
      replayedRequest: replayRequest(req, body, req.headers),
      sentMetadata: undefined
    }
  }

  const sentMetadata = parseJson(body)
  const rewritten = rewriteScope(sentMetadata)
  if (rewritten === undefined) {
    return {
      replayedRequest: replayRequest(req, body, req.headers),
      sentMetadata
    }
  }
  const headers = {...req.headers, 'content-length': String(rewritten.length)}
  delete headers['transfer-encoding']
  return {replayedRequest: replayRequest(req, rewritten, headers), sentMetadata}
}

function parseJson(body: Buffer): unknown {
  try {
    return JSON.parse(body.toString('utf8'))
  } catch {
    return undefined
  }
}

function rewriteScope(sentMetadata: unknown): Buffer | undefined {
  const metadata = scopedMetadataSchema.safeParse(sentMetadata)
  if (!metadata.success) return undefined
  const {scope, ...rest} = metadata.data
  const scopes = scope.split(' ')
  if (!scopes.some((value) => IMPLIED_SCOPES.has(value))) return undefined
  const remaining = scopes.filter(
    (value) => value !== '' && !IMPLIED_SCOPES.has(value)
  )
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
