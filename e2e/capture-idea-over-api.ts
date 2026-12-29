import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import type {IdeaType} from '../common/src/idea-type-schema.ts'
import {sendToApi} from './send-to-api.ts'

export async function captureIdeaOverApi(
  page: Page,
  title: string,
  coreStatement: string,
  ideaType: IdeaType = 'software'
): Promise<Idea> {
  return sendToApi<Idea>(page, 'POST', '/api/ideas', {
    title,
    coreStatement,
    ideaType
  })
}
