import type {APIRequestContext, Page} from '@playwright/test'
import {createAuthorizationRequest} from './create-authorization-request.ts'

// Opens the request of an Agent that asks for an address it didn't register.
export async function openRequestWithWrongReturnAddress(
  page: Page,
  request: APIRequestContext,
  agentName: string | null,
  returnAddress: string
): Promise<void> {
  const {url} = await createAuthorizationRequest(request, {agentName})
  const asked = new URL(url, 'http://placeholder.invalid')
  asked.searchParams.set('redirect_uri', returnAddress)
  await page.goto(asked.pathname + asked.search)
}
