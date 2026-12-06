import type {FastifyInstance, FastifyReply, FastifyRequest} from 'fastify'
import type {Actor} from '../actor.ts'
import type {Auth, WebSession} from '../modules/auth/index.ts'
import {parsePath} from '../url-path.ts'

declare module 'fastify' {
  interface FastifyRequest {
    actor: Actor | null
  }
}

export const sessionCookieName = 'alexandria_session'

const publicApiPaths = [/^\/api\/health$/, /^\/api\/auth\//]

export interface SessionCookieOptions {
  secure: boolean
}

export function registerAuthentication(
  app: FastifyInstance,
  auth: Auth,
  cookieOptions: SessionCookieOptions
): void {
  app.decorateRequest('actor', null)
  app.addHook('onRequest', (request, reply, done) => {
    const path = parsePath(request.url)
    if (
      path.startsWith('/api/') &&
      !publicApiPaths.some((pattern) => pattern.test(path))
    ) {
      try {
        const session = auth.authenticateWebSession(
          request.cookies[sessionCookieName]
        )
        setSessionCookie(reply, session, cookieOptions)
        request.actor = session.actor
      } catch (error) {
        done(error as Error)
        return
      }
    }
    done()
  })
}

export function actorOf(request: FastifyRequest): Actor {
  if (request.actor === null) {
    throw new Error(`No actor was resolved for ${request.url}`)
  }
  return request.actor
}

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
