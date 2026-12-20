import {expect, type Page} from '@playwright/test'

// Answers with the tool's structured result, once it is sure the call worked.
export async function callMcpTool(
  page: Page,
  accessToken: string,
  name: string,
  toolArguments: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await page.request.post('/mcp', {
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${accessToken}`
    },
    data: {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {name, arguments: toolArguments}
    }
  })
  expect(response.status()).toBe(200)
  const body = await response.text()
  const message = body.startsWith('{')
    ? body
    : (body.split('\n').find((line) => line.startsWith('data: ')) ?? '').slice(
        'data: '.length
      )
  const {result} = JSON.parse(message) as {
    result: {isError?: boolean; structuredContent: Record<string, unknown>}
  }
  expect(result.isError).not.toBe(true)
  return result.structuredContent
}
