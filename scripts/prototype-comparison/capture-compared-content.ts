import type {Page} from '@playwright/test'
import {logInAndOpenIdeas} from '../../e2e/log-in-and-open-ideas.ts'
import type {ComparedContent} from './compared-content.ts'

/** Logs in. What the screens show is created here too, once there are any. */
export async function captureComparedContent(
  page: Page
): Promise<ComparedContent> {
  await logInAndOpenIdeas(page)
  return {ideas: '/ideas'}
}
