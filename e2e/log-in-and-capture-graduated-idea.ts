import type {Page} from '@playwright/test'
import {changeIdea} from './change-idea.ts'
import {captureReadyIdeaOverApi} from './capture-ready-idea-over-api.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {logInOverApi} from './log-in-over-api.ts'
import {openIdeaAtStage} from './open-idea-at-stage.ts'

export async function logInAndCaptureGraduatedIdea(
  page: Page,
  idea: Parameters<typeof captureReadyIdeaOverApi>[1],
  link = KETTLE_REPOSITORY_LINK
): Promise<void> {
  await logInOverApi(page)
  const ready = await captureReadyIdeaOverApi(page, idea)
  await openIdeaAtStage(
    page,
    await changeIdea(page, ready, 'POST', 'graduate', {link}),
    'Graduated today'
  )
}
