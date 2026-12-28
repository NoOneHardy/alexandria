import {
  type ConnectInteraction,
  connectInteractionSchema
} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import {connectResumeSchema} from '@alexandria/common/connect-resume-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import type {LightMyRequestResponse} from 'fastify'
import type {Browser} from '../../../shared/testing/create-browser.ts'
import {TEST_ORIGIN} from '../../../shared/testing/test-origin.ts'
import {startWebLogin} from '../../testing/start-web-login.ts'
import {submitFakeLogin} from '../../testing/submit-fake-login.ts'
import {CONNECT_PAGE_ACCEPT} from './connect-page-accept.ts'
import {leavesTheApp} from './leaves-the-app.ts'

interface ConnectAnswers {
  decision?: ConsentChoice
  // The GitHub ID to log in as when the flow asks for an upstream login.
  fakeLogin?: string
}

export async function answerConnectPages(
  browser: Browser,
  connectPage: URL,
  {decision = 'allow', fakeLogin}: ConnectAnswers = {}
): Promise<{prompts: ConnectInteraction[]; leftFor: URL}> {
  const prompts: ConnectInteraction[] = []
  let next = connectPage
  while (next.pathname.startsWith('/connect/')) {
    const interaction = expectOk(
      await browser.request(`${next.pathname}/api/interaction`)
    )
    const prompt = connectInteractionSchema.parse(interaction.json())
    prompts.push(prompt)
    const answer = expectOk(
      prompt.prompt === 'login'
        ? await browser.request(`${next.pathname}/api/login`, {method: 'POST'})
        : await browser.request(`${next.pathname}/api/consent`, {
            method: 'POST',
            json: {decision}
          })
    )
    const redirect = new URL(
      connectRedirectSchema.parse(answer.json()).redirectTo,
      TEST_ORIGIN
    )
    // The login page, whose button starts the upstream login.
    if (redirect.pathname === '/login') {
      if (fakeLogin === undefined) {
        throw new Error('The flow asked for an upstream login')
      }
      next = await browser.follow(
        await submitFakeLogin(
          browser,
          await startWebLogin(
            browser,
            `/api/auth/login?${redirect.searchParams.toString()}`
          ),
          fakeLogin
        ),
        leavesTheApp
      )
      continue
    }
    // The connect page fetches where the request goes on, so an answer that only
    // a browser could follow is a failure here too.
    const resumed = expectOk(
      await browser.request(redirect.href, {accept: CONNECT_PAGE_ACCEPT})
    )
    next = new URL(
      connectResumeSchema.parse(resumed.json()).redirectTo,
      TEST_ORIGIN
    )
  }
  return {prompts, leftFor: next}
}

function expectOk(response: LightMyRequestResponse): LightMyRequestResponse {
  if (response.statusCode !== 200) {
    throw new Error(
      `The connect API answered ${String(response.statusCode)}: ${response.body}`
    )
  }
  return response
}
