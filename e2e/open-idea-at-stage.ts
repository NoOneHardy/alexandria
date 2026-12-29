import {expect, type Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'

export async function openIdeaAtStage(
  page: Page,
  {id}: Idea,
  stage: string
): Promise<void> {
  await page.goto(`/ideas/${id}`)
  await expect(
    page.getByText(`Current stage: ${stage}`, {exact: true})
  ).toBeVisible()
}
