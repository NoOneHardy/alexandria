import type {Page} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {connectAgent} from './connect-agent.ts'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'
import {KETTLE_PROPOSED_STATEMENT} from './kettle-proposed-statement.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {proposeCoreStatementOverMcp} from './propose-core-statement-over-mcp.ts'

interface ProposedIdea {
  title: string
  proposed: string
}

// Leaves the page on the Agent's callback.
export async function logInAndProposeOnTwoIdeas(
  page: Page,
  run: string
): Promise<{kettle: ProposedIdea; teapot: ProposedIdea}> {
  const kettle = {
    title: `${KETTLE_TITLE} ${run}`,
    proposed: `${KETTLE_PROPOSED_STATEMENT} ${run}`
  }
  const teapot = {
    title: `Self-warming teapot ${run}`,
    proposed: `A teapot that keeps tea at the temperature it was made for ${run}`
  }
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle.title, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, teapot.title, `A teapot that stays warm ${run}`)
  const ideaIds = new Map<ProposedIdea, string>()
  for (const idea of [kettle, teapot]) {
    const href = await page
      .getByRole('link', {name: idea.title, exact: true})
      .getAttribute('href')
    const ideaId = href?.split('/').at(-1)
    if (ideaId === undefined) throw new Error(`No link to ${idea.title}`)
    ideaIds.set(idea, ideaId)
  }
  // One Agent proposes both: each connection registers a client, and the
  // registrations are limited per hour.
  const accessToken = await connectAgent(page)
  for (const [idea, ideaId] of ideaIds) {
    await proposeCoreStatementOverMcp(page, accessToken, ideaId, {
      coreStatement: idea.proposed,
      reason: KETTLE_PROPOSAL_REASON
    })
  }
  return {kettle, teapot}
}
