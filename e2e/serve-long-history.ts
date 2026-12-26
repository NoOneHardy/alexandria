import type {Page} from '@playwright/test'

interface ServedContribution {
  kind: string
  body: string
  agentClientId: string | null
  agentName: string | null
  createdAt: string | null
}

const YEAR = 2025

/**
 * Lets every Idea that is loaded have a History of `count` changes: the one it
 * was captured with, which has no date, and then Questions asked in turn by an
 * Agent and by the person, one a day. With `keepsChanges`, what else happened
 * to it stays and comes on top of `count`.
 */
export async function serveLongHistory(
  page: Page,
  count: number,
  {keepsChanges = false}: {keepsChanges?: boolean} = {}
): Promise<void> {
  await page.route(/\/api\/ideas\/[^/]+$/, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    const response = await route.fetch()
    const idea = (await response.json()) as {
      contributions: ServedContribution[]
    }
    const [captured, ...changes] = idea.contributions
    if (captured === undefined) throw new Error('The Idea has no Contribution')
    const asked = Array.from({length: count - 1}, (_, index) => ({
      ...captured,
      kind: 'question-added',
      body: `Question ${String(index + 1)}`,
      agentClientId: index % 2 === 0 ? 'agent-1' : null,
      agentName: index % 2 === 0 ? 'E2E Agent' : null,
      createdAt: new Date(Date.UTC(YEAR, 0, index + 1, 12)).toISOString()
    }))
    await route.fulfill({
      response,
      json: {
        ...idea,
        contributions: [
          {...captured, createdAt: null},
          ...(keepsChanges ? changes : []),
          ...asked
        ]
      }
    })
  })
}
