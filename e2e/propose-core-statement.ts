import {expect, type Page} from '@playwright/test'
import {connectAgent} from './connect-agent.ts'
import {proposeCoreStatementOverMcp} from './propose-core-statement-over-mcp.ts'

// Needs the detail view of the Idea to be open, and comes back to it.
export async function proposeCoreStatement(
  page: Page,
  proposed: {coreStatement: string; reason: string}
): Promise<void> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const ideaUrl = page.url()
  const ideaId = new URL(ideaUrl).pathname.split('/').at(-1)
  if (ideaId === undefined) throw new Error(`No Idea in ${ideaUrl}`)
  await proposeCoreStatementOverMcp(
    page,
    await connectAgent(page),
    ideaId,
    proposed
  )
  await page.goto(ideaUrl)
}
