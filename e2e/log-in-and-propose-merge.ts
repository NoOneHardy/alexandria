import {expect, type Page} from '@playwright/test'
import {callMcpTool} from './call-mcp-tool.ts'
import {captureIdea} from './capture-idea.ts'
import {connectAgent} from './connect-agent.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'
import {readIdeaId} from './read-idea-id.ts'

// Ends on the Idea list.
export async function logInAndProposeMerge(
  page: Page,
  run: string
): Promise<{
  kettle: string
  teapot: string
  merged: string
  coreStatement: string
}> {
  const kettle = `${KETTLE_TITLE} ${run}`
  const teapot = `Self-warming teapot ${run}`
  const merged = `Tea set that knows you ${run}`
  const coreStatement = `Tea things that remember how you take tea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
  const ideaIds = [
    await readIdeaId(page, kettle),
    await readIdeaId(page, teapot)
  ]
  const proposal = await callMcpTool(
    page,
    await connectAgent(page),
    'propose_merge',
    {
      ideaIds,
      title: merged,
      coreStatement,
      ideaType: 'business',
      reason: MERGE_PROPOSAL_REASON
    }
  )
  expect(proposal).toMatchObject({state: 'open'})
  await page.goto('/ideas')
  return {kettle, teapot, merged, coreStatement}
}
