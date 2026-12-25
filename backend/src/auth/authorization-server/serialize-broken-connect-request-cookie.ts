import {fastifyCookie} from '@fastify/cookie'
import type {BrokenConnectRequest} from '@alexandria/common/broken-connect-request-schema'
import {BROKEN_CONNECT_REQUEST_PATH} from '@alexandria/common/broken-connect-request-path'
import {BROKEN_CONNECT_REQUEST_COOKIE_NAME} from './broken-connect-request-cookie-name.ts'

const BROKEN_CONNECT_REQUEST_LIFETIME_SECONDS = 10 * 60

// The `Set-Cookie` value that carries a broken Connect Request to its page.
// Signed the way `@fastify/cookie` signs, since a route reads it, though
// `oidc-provider` sets it.
export function serializeBrokenConnectRequestCookie(
  brokenRequest: BrokenConnectRequest,
  {secret, secure}: {secret: string; secure: boolean}
): string {
  return fastifyCookie.serialize(
    BROKEN_CONNECT_REQUEST_COOKIE_NAME,
    fastifyCookie.sign(
      Buffer.from(JSON.stringify(brokenRequest)).toString('base64url'),
      secret
    ),
    {
      path: BROKEN_CONNECT_REQUEST_PATH,
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: BROKEN_CONNECT_REQUEST_LIFETIME_SECONDS
    }
  )
}
