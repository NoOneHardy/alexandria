import type {Page} from '@playwright/test'
import {captureExploredIdeaOverApi} from './capture-explored-idea-over-api.ts'
import {logInOverApi} from './log-in-over-api.ts'
import {openIdeaAtStage} from './open-idea-at-stage.ts'

export async function logInAndCaptureExploredIdea(
  page: Page,
  idea: Parameters<typeof captureExploredIdeaOverApi>[1]
): Promise<void> {
  await logInOverApi(page)
  await openIdeaAtStage(
    page,
    await captureExploredIdeaOverApi(page, idea),
    'Explored'
  )
}
