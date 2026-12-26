import {expect, type Page} from '@playwright/test'
import {callMcpTool} from './call-mcp-tool.ts'
import {connectAgent} from './connect-agent.ts'

/** Lets an Agent ask a Question on the shown Idea, and ends on the list. */
export async function addQuestionOverMcp(
  page: Page,
  text: string
): Promise<void> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const ideaId = new URL(page.url()).pathname.split('/').at(-1)
  const accessToken = await connectAgent(page)
  const {version} = await callMcpTool(page, accessToken, 'get_idea', {ideaId})
  await callMcpTool(page, accessToken, 'add_question', {
    ideaId,
    version,
    text,
    blocking: false
  })
  await page.goto('/ideas')
}
