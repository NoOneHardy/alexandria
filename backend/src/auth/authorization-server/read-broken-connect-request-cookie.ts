import {
  type BrokenConnectRequest,
  brokenConnectRequestSchema
} from '@alexandria/common/broken-connect-request-schema'
import type {FastifyRequest} from 'fastify'
import {BROKEN_CONNECT_REQUEST_COOKIE_NAME} from './broken-connect-request-cookie-name.ts'

export function readBrokenConnectRequestCookie(
  request: FastifyRequest
): BrokenConnectRequest | null {
  const cookie = request.cookies[BROKEN_CONNECT_REQUEST_COOKIE_NAME]
  const unsigned = cookie === undefined ? null : request.unsignCookie(cookie)
  return unsigned?.valid === true
    ? brokenConnectRequestSchema.parse(
        JSON.parse(Buffer.from(unsigned.value, 'base64url').toString())
      )
    : null
}
