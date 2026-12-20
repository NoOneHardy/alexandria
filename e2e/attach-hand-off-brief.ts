import {expect, type Page} from '@playwright/test'
import {callMcpTool} from './call-mcp-tool.ts'
import {connectAgent} from './connect-agent.ts'

// Needs the detail view of a Graduated Idea to be open, and comes back to it.
// Each call connects a new Agent, all named E2E Agent.
export async function attachHandOffBrief(
  page: Page,
  handOffBrief: string
): Promise<void> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const ideaUrl = page.url()
  const ideaId = new URL(ideaUrl).pathname.split('/').at(-1)
  const accessToken = await connectAgent(page)
  const {version} = await callMcpTool(page, accessToken, 'get_idea', {ideaId})
  await callMcpTool(page, accessToken, 'attach_hand_off_brief', {
    ideaId,
    handOffBrief,
    version
  })
  await page.goto(ideaUrl)
}
