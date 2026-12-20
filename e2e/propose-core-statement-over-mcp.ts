import {expect, type Page} from '@playwright/test'

export async function proposeCoreStatementOverMcp(
  page: Page,
  accessToken: string,
  ideaId: string,
  proposed: {coreStatement: string; reason: string}
): Promise<void> {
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
}
