import type {Page} from '@playwright/test'
import {expectCapturedIdea} from './expect-captured-idea.ts'

export async function captureIdea(
  page: Page,
  title: string,
  coreStatement: string
): Promise<void> {
  const form = page.getByRole('region', {name: 'Capture an Idea', exact: true})
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await form.getByRole('radio', {name: 'Software', exact: true}).check()
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expectCapturedIdea(page, title)
}
