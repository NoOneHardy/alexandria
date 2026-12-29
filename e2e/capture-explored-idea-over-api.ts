import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import {changeIdea} from './change-idea.ts'
import {captureIdeaOverApi} from './capture-idea-over-api.ts'
import {addProblemOverApi} from './add-problem-over-api.ts'

export async function captureExploredIdeaOverApi(
  page: Page,
  {title, idea, problem}: {title: string; idea: string; problem: string}
): Promise<Idea> {
  const spark = await captureIdeaOverApi(page, title, idea)
  const {id: problemId} = await addProblemOverApi(page, problem)
  const linked = await changeIdea(page, spark, 'PUT', `problems/${problemId}`)
  return changeIdea(page, linked, 'PUT', 'stage', {stage: 'explored'})
}
