import type {FastifyReply} from 'fastify'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import {sessionCookieName} from './session-cookie-name.ts'

export function clearSessionCookie(
  reply: FastifyReply,
  {secure}: SessionCookieOptions
): void {
  reply.clearCookie(sessionCookieName, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure
  })
}
