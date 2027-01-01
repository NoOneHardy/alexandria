import {expect, type Request, test as base} from '@playwright/test'
import {holdMousePresses} from './hold-mouse-presses.ts'
import {isShaken} from './is-shaken.ts'
import {slowPageDown} from './slow-page-down.ts'

const NETWORK_QUIET_MS = 500

interface SteadyFixtures {
  /**
   * Ends the session of the page's context. Every answer to a logged-in request
   * sets the session cookie again, so it waits until none is on its way. The
   * load state `networkidle` doesn't: it stays reached after the first load.
   */
  endSession: () => Promise<void>
  steadyPage: undefined
}

/**
 * Playwright's `test` with what keeps a test from failing now and then. Every
 * spec takes it in place of Playwright's own; `docs/agents/flaky-e2e.md` says
 * what it covers and what is left to the test.
 */
export const test = base.extend<SteadyFixtures>({
  endSession: async ({page}, use) => {
    const openRequests = new Set<Request>()
    let changedAt = Date.now()
    page.on('request', (request) => {
      openRequests.add(request)
      changedAt = Date.now()
    })
    const settle = (request: Request) => {
      openRequests.delete(request)
      changedAt = Date.now()
    }
    page.on('requestfinished', settle)
    page.on('requestfailed', settle)
    await use(async () => {
      await expect
        .poll(
          () =>
            openRequests.size === 0 &&
            Date.now() - changedAt >= NETWORK_QUIET_MS
        )
        .toBe(true)
      // eslint-disable-next-line no-restricted-syntax -- the one place that waits for the answers first
      await page.context().clearCookies()
    })
  },
  steadyPage: [
    async ({page}, use, testInfo) => {
      holdMousePresses(page)
      if (isShaken) await slowPageDown(page, testInfo)
      await use(undefined)
      // A handler still waiting for an answer would fail the finished test.
      await Promise.all(
        page
          .context()
          .pages()
          .map((tab) => tab.unrouteAll({behavior: 'ignoreErrors'}))
      )
    },
    {auto: true}
  ]
})
