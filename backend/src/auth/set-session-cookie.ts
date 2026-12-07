import type {FastifyReply} from 'fastify'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import type {WebSession} from './models/web-session.ts'
import {sessionCookieName} from './session-cookie-name.ts'

export function setSessionCookie(
  reply: FastifyReply,
  session: WebSession,
  {secure}: SessionCookieOptions
): void {
  reply.setCookie(sessionCookieName, session.token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    expires: session.expiresAt
  })
}
