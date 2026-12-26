import type {Page} from '@playwright/test'

/** The server refuses whatever is posted to an address, and answers the rest. */
export function refusePosts(page: Page, url: string): Promise<unknown> {
  return page.route(url, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({status: 429, json: {}})
      : route.fallback()
  )
}
