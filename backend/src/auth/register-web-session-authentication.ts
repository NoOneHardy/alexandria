import type {FastifyInstance} from 'fastify'
import type {Actor} from '../shared/models/actor.ts'
import {parsePath} from '../shared/parse-path.ts'
import type {Auth} from './models/auth.ts'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import {SESSION_COOKIE_NAME} from './session-cookie-name.ts'
import {setSessionCookie} from './set-session-cookie.ts'

declare module 'fastify' {
  interface FastifyRequest {
    actor: Actor | null
  }
}

const publicApiPaths = [/^\/api\/health$/, /^\/api\/auth\//]

export function registerWebSessionAuthentication(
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
          request.cookies[SESSION_COOKIE_NAME]
        )
        setSessionCookie(reply, session, cookieOptions)
        request.actor = session.actor
      } catch (error) {
        done(error instanceof Error ? error : new Error(String(error)))
        return
      }
    }
    done()
  })
}
