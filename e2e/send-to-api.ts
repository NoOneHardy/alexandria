import {expect, type Page} from '@playwright/test'

/**
 * Sends a request as the Account logged in on the page, without the page
 * noticing, and answers with what came back. Sets up what a test starts from:
 * what the test is about goes through the UI.
 */
export async function sendToApi<Answer>(
  page: Page,
  method: 'POST' | 'PUT',
  path: string,
  data: Record<string, unknown>
): Promise<Answer> {
  const response = await page.request.fetch(path, {method, data})
  expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBe(
    true
  )
  return (await response.json()) as Answer
}
