import type {Page} from '@playwright/test'
import {captureReadyIdeaOverApi} from './capture-ready-idea-over-api.ts'
import {logInOverApi} from './log-in-over-api.ts'
import {openIdeaAtStage} from './open-idea-at-stage.ts'

export async function logInAndCaptureReadyIdea(
  page: Page,
  idea: Parameters<typeof captureReadyIdeaOverApi>[1]
): Promise<void> {
  await logInOverApi(page)
  await openIdeaAtStage(
    page,
    await captureReadyIdeaOverApi(page, idea),
    'Ready'
  )
}
