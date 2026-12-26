import {expect, type Page} from '@playwright/test'
import {getScaleChoice} from './get-scale-choice.ts'
import {openRow} from './open-row.ts'

export async function chooseScale(
  page: Page,
  scale: 'Small' | 'Large'
): Promise<void> {
  await openRow(page, 'Scale')
  const choice = getScaleChoice(page, scale)
  await choice.click()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
}
