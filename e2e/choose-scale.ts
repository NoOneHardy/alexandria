import {expect, type Page} from '@playwright/test'
import {getScaleChoice} from './get-scale-choice.ts'

export async function chooseScale(
  page: Page,
  scale: 'Small' | 'Large'
): Promise<void> {
  const choice = getScaleChoice(page, scale)
  await choice.check()
  await expect(choice).toBeChecked()
}
