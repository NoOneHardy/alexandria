import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import {changeIdea} from './change-idea.ts'
import {captureExploredIdeaOverApi} from './capture-explored-idea-over-api.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'

export async function captureReadyIdeaOverApi(
  page: Page,
  idea: Parameters<typeof captureExploredIdeaOverApi>[1]
): Promise<Idea> {
  let changed = await captureExploredIdeaOverApi(page, idea)
  changed = await changeIdea(page, changed, 'PUT', 'scale', {scale: 'small'})
  changed = await changeIdea(page, changed, 'PUT', 'stage', {stage: 'shaped'})
  changed = await changeIdea(page, changed, 'PUT', 'first-step', {
    firstStep: KETTLE_FIRST_STEP
  })
  return changeIdea(page, changed, 'PUT', 'stage', {stage: 'ready'})
}
