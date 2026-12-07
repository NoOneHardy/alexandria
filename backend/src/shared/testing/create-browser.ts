import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {location} from './location.ts'

const origin = 'http://localhost:8080'

interface StoredCookie {
  value: string
  path: string
}

interface BrowserRequest {
  method?: 'GET' | 'POST'
  json?: unknown
  form?: Record<string, string>
}

/**
 * A browser driving the app through inject: it keeps cookies by name and path
 * and sends each request the cookies whose path covers it.
 */
export function createBrowser(app: FastifyInstance) {
  const jar = new Map<string, StoredCookie>()

  function cookieHeader(pathname: string): string {
    return [...jar]
      .filter(([, {path}]) => pathname.startsWith(path))
      .map(([name, {value}]) => `${name}=${value}`)
      .join('; ')
  }

  async function request(
    url: string,
    {method = 'GET', json, form}: BrowserRequest = {}
  ): Promise<LightMyRequestResponse> {
    const target = new URL(url, origin)
    if (target.origin !== origin) {
      throw new Error(`The browser left the app for ${target.href}`)
    }
    const response = await app.inject({
      method,
      url: target.pathname + target.search,
      headers: {
        cookie: cookieHeader(target.pathname),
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
      if (expired) {
        jar.delete(cookie.name)
      } else {
        jar.set(cookie.name, {value: cookie.value, path: cookie.path ?? '/'})
      }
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
          form: hiddenInputs(current.body)
        })
        continue
      }
      const next = new URL(location(current), origin)
      if (stopAt(next)) {
        return next
      }
      current = await request(next.href)
    }
    throw new Error('Too many redirects')
  }

  return {request, follow}
}

export type Browser = ReturnType<typeof createBrowser>

function hiddenInputs(html: string): Record<string, string> {
  return Object.fromEntries(
    [
      ...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)
    ].map(([, name = '', value = '']) => [name, value])
  )
}
