import {expect, type Page} from '@playwright/test'
import {callMcpTool} from './call-mcp-tool.ts'
import {connectAgent} from './connect-agent.ts'
import {KETTLE_BUILDING_MODEL} from './kettle-building-model.ts'

// Needs the detail view of an Idea to be open, and comes back to it. Each call
// connects a new Agent, all named E2E Agent.
export async function attachBuildingSet(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const ideaUrl = page.url()
  const ideaId = new URL(ideaUrl).pathname.split('/').at(-1)
  const accessToken = await connectAgent(page)
  const {version} = await callMcpTool(page, accessToken, 'get_idea', {ideaId})
  await callMcpTool(page, accessToken, 'attach_building_set', {
    ideaId,
    version,
    shaped: KETTLE_BUILDING_MODEL,
    ready: KETTLE_BUILDING_MODEL,
    graduated: KETTLE_BUILDING_MODEL
  })
  await page.goto(ideaUrl)
}
