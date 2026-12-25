import type {RefusedLogin} from '@alexandria/common/refused-login-schema'
import type {FastifyReply} from 'fastify'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import {REFUSED_LOGIN_COOKIE_NAME} from './refused-login-cookie-name.ts'
import {REFUSED_LOGIN_PATH} from './refused-login-path.ts'

const REFUSED_LOGIN_LIFETIME_SECONDS = 10 * 60

// Signed and kept by the browser, so that the "not allowed" page shows who
// GitHub logged in, not what its address claims.
export function setRefusedLoginCookie(
  reply: FastifyReply,
  refusedLogin: RefusedLogin,
  {secure}: SessionCookieOptions
): void {
  reply.setCookie(REFUSED_LOGIN_COOKIE_NAME, JSON.stringify(refusedLogin), {
    path: REFUSED_LOGIN_PATH,
    httpOnly: true,
    sameSite: 'lax',
    secure,
    signed: true,
    maxAge: REFUSED_LOGIN_LIFETIME_SECONDS
  })
}
