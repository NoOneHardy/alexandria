import type {Page} from '@playwright/test'

// Returns the Agent's callback URL with the answer in it. The app has no such
// page and redirects to its start page at once, so the URL is read from the
// request, and the wait for it starts before the click.
export async function answerConnectRequest(
  page: Page,
  answer: 'Allow' | 'Deny'
): Promise<URL> {
  const [callback] = await Promise.all([
    page.waitForRequest((request) =>
      request.url().includes('/e2e-agent-callback?')
    ),
    page.getByRole('button', {name: answer, exact: true}).click()
  ])
  return new URL(callback.url())
}
