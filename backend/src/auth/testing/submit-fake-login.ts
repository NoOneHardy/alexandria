import type {LightMyRequestResponse} from 'fastify'
import type {Browser} from '../../shared/testing/create-browser.ts'

export async function submitFakeLogin(
  browser: Browser,
  fakePage: URL,
  id: string,
  name = ''
): Promise<LightMyRequestResponse> {
  const page = await browser.request(fakePage.href)
  if (page.statusCode !== 200) {
    throw new Error(`The fake login page answered ${String(page.statusCode)}`)
  }
  return browser.request(
    `/api/auth/callback?${new URLSearchParams({
      state: fakePage.searchParams.get('state') ?? '',
      id,
      name
    }).toString()}`
  )
}
