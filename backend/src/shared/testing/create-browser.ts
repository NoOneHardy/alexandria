import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {readLocation} from './read-location.ts'
import {TEST_ORIGIN} from './test-origin.ts'

interface StoredCookie {
  value: string
  path: string
}

interface BrowserRequest {
  method?: 'GET' | 'POST'
  json?: unknown
  form?: Record<string, string>
  accept?: string
}

/**
 * A browser driving the app through inject: it keeps cookies by name and path
 * and sends each request the cookies whose path covers it.
 */
export function createBrowser(app: FastifyInstance) {
  const jar = new Map<string, StoredCookie>()

  function buildCookieHeader(pathname: string): string {
    return [...jar]
      .filter(([, {path}]) => pathname.startsWith(path))
      .map(([name, {value}]) => `${name}=${value}`)
      .join('; ')
  }

  async function request(
    url: string,
    {method = 'GET', json, form, accept}: BrowserRequest = {}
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
        ...(accept === undefined ? {} : {accept}),
        ...(form === undefined
          ? {}
          : {'content-type': 'application/x-www-form-urlencoded'})
      },
      ...(json === undefined ? {} : {payload: json as object}),
      ...(form === undefined
        ? {}
        : {payload: new URLSearchParams(form).toString()})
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
      if (expired) jar.delete(cookie.name)
      else jar.set(cookie.name, {value: cookie.value, path: cookie.path ?? '/'})
    }
    return response
  }

  async function follow(
    response: LightMyRequestResponse,
    stopAt: (url: URL) => boolean
  ): Promise<URL> {
    let current = response
    for (let hops = 0; hops < 10; hops++) {
      const autoSubmitted = /<form method="post" action="([^"]+)">/.exec(
        current.body
      )
      if (current.statusCode === 200 && autoSubmitted?.[1] !== undefined) {
        current = await request(autoSubmitted[1], {
          method: 'POST',
          form: readHiddenInputs(current.body)
        })
        continue
      }
      const next = new URL(readLocation(current), TEST_ORIGIN)
      if (stopAt(next)) return next
      current = await request(next.href)
    }
    throw new Error('Too many redirects')
  }

  return {request, follow}
}

export type Browser = ReturnType<typeof createBrowser>

function readHiddenInputs(html: string): Record<string, string> {
  return Object.fromEntries(
    [
      ...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)
    ].map(([, name = '', value = '']) => [name, value])
  )
}
