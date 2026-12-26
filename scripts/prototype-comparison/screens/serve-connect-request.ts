import type {Page} from '@playwright/test'
import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'

/** Opens a Connect Request that the server describes like this, or not at all. */
export async function serveConnectRequest(
  page: Page,
  interaction: ConnectInteraction | 'gone' | 'unreachable' | 'slow',
  address = '/connect/compared'
): Promise<void> {
  await page.unroute('**/api/interaction')
  await page.route('**/api/interaction', (route) => {
    switch (interaction) {
      case 'gone':
        return route.fulfill({status: 400, json: {}})
      case 'unreachable':
        return route.abort()
      case 'slow':
        return undefined
      default:
        return route.fulfill({json: interaction})
    }
  })
  await page.goto(address)
}
