import type {Page} from '@playwright/test'
import {callMcpTool} from '../../e2e/call-mcp-tool.ts'
import {captureIdea} from '../../e2e/capture-idea.ts'
import {connectAgent} from '../../e2e/connect-agent.ts'
import {logInAndOpenIdeas} from '../../e2e/log-in-and-open-ideas.ts'
import {readIdeaId} from '../../e2e/read-idea-id.ts'
import type {ComparedContent} from './compared-content.ts'

const LAMP_TITLE = 'Bedtime lamp'
const CURTAIN_TITLE = 'Sunrise curtain'

/**
 * Lets an Agent add a Note to one of two Sparks and propose to merge them.
 * Returns the addresses of the Proposal and of the first of them.
 */
export async function proposeMergeAndChangeIdea(
  page: Page
): Promise<Pick<ComparedContent, 'mergeProposal' | 'proposedIdea'>> {
  await logInAndOpenIdeas(page)
  await captureIdea(page, LAMP_TITLE, 'A lamp that dims at bedtime')
  await captureIdea(page, CURTAIN_TITLE, 'A curtain that opens at sunrise')
  const lampId = await readIdeaId(page, LAMP_TITLE)
  const curtainId = await readIdeaId(page, CURTAIN_TITLE)
  const accessToken = await connectAgent(page)
  const {version} = await callMcpTool(page, accessToken, 'get_idea', {
    ideaId: lampId
  })
  await callMcpTool(page, accessToken, 'add_note', {
    ideaId: lampId,
    text: 'Both follow the light of the day.',
    version
  })
  const {id} = await callMcpTool(page, accessToken, 'propose_merge', {
    ideaIds: [lampId, curtainId],
    title: 'Bedroom that follows the sun',
    coreStatement: 'Light that dims at bedtime and comes back at sunrise',
    ideaType: 'software',
    reason: 'Both change the light at the ends of the day'
  })
  const buildAddress = (path: string): string => new URL(path, page.url()).href
  return {
    mergeProposal: buildAddress(`/ideas/merge-proposals/${String(id)}`),
    proposedIdea: buildAddress(`/ideas/${lampId}`)
  }
}
