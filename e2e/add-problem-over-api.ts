import type {Page} from '@playwright/test'
import type {Problem} from '../common/src/problem-schema.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {sendToApi} from './send-to-api.ts'

export async function addProblemOverApi(
  page: Page,
  title: string,
  statement = KETTLE_PROBLEM
): Promise<Problem> {
  return sendToApi<Problem>(page, 'POST', '/api/problems', {title, statement})
}
