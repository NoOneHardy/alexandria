import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {readLocation} from './read-location.ts'
import {TEST_ORIGIN} from './test-origin.ts'

interface StoredCookie {
  name: string
  value: string
  path: string
}

interface BrowserRequest {
  method?: 'GET' | 'POST'
  json?: unknown
  accept?: string
}

/**
 * A browser driving the app through inject: it keeps cookies by name and path
 * and sends each request the cookies whose path covers it.
 */
export function createBrowser(app: FastifyInstance) {
  const jar = new Map<string, StoredCookie>()

  function buildCookieHeader(pathname: string): string {
    return [...jar.values()]
      .filter(({path}) => pathname.startsWith(path))
      .map(({name, value}) => `${name}=${value}`)
      .join('; ')
  }

  async function request(
    url: string,
    {method = 'GET', json, accept}: BrowserRequest = {}
  ): Promise<LightMyRequestResponse> {
    const target = new URL(url, TEST_ORIGIN)
    if (target.origin !== TEST_ORIGIN) {
      throw new Error(`The browser left the app for ${target.href}`)
    }
    const response = await app.inject({
      method,
      url: target.pathname + target.search,
      headers: {
        cookie: buildCookieHeader(target.pathname),
        ...(accept === undefined ? {} : {accept})
      },
      ...(json === undefined ? {} : {payload: json as object})
    })
    for (const cookie of response.cookies as {
      name: string
      value: string
      path?: string
      expires?: Date
      maxAge?: number
    }[]) {
      const expired =
        cookie.value === '' ||
        cookie.maxAge === 0 ||
        (cookie.expires !== undefined && cookie.expires.getTime() <= Date.now())
      const {name, value, path = '/'} = cookie
      const key = `${name} ${path}`
      if (expired) jar.delete(key)
      else jar.set(key, {name, value, path})
    }
    return response
  }

  async function follow(
    response: LightMyRequestResponse,
    stopAt: (url: URL) => boolean
  ): Promise<URL> {
    let current = response
    for (let hops = 0; hops < 10; hops++) {
      const next = new URL(readLocation(current), TEST_ORIGIN)
      if (stopAt(next)) return next
      current = await request(next.href)
    }
    throw new Error('Too many redirects')
  }

  // As when a cookie runs out before the others.
  function forgetCookie(name: string): void {
    for (const [key, cookie] of jar) if (cookie.name === name) jar.delete(key)
  }

  return {request, follow, forgetCookie}
}

export type Browser = ReturnType<typeof createBrowser>
