import {expect, type Page} from '@playwright/test'
import {connectAgent} from './connect-agent.ts'

// Needs the detail view of the Idea to be open, and comes back to it.
export async function proposeCoreStatement(
  page: Page,
  proposed: {coreStatement: string; reason: string}
): Promise<void> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const ideaUrl = page.url()
  const ideaId = new URL(ideaUrl).pathname.split('/').at(-1)
  const accessToken = await connectAgent(page)
  const response = await page.request.post('/mcp', {
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${accessToken}`
    },
    data: {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'propose_core_statement',
        arguments: {ideaId, ...proposed}
      }
    }
  })
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain('"state":"open"')
  await page.goto(ideaUrl)
}
