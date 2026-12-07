import type {FastifyReply} from 'fastify'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import {SESSION_COOKIE_NAME} from './session-cookie-name.ts'

export function clearSessionCookie(
  reply: FastifyReply,
  {secure}: SessionCookieOptions
): void {
  reply.clearCookie(SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure
  })
}
