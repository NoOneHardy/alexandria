import {expect, type Page} from '@playwright/test'
import {showIdeaGroup} from './show-idea-group.ts'

export async function expectCapturedIdea(
  page: Page,
  title: string
): Promise<void> {
  await showIdeaGroup(page, 'Spark')
  const spark = page.getByRole('list', {name: 'Spark', exact: true})
  await expect(
    spark.getByRole('link', {name: title, exact: true})
  ).toBeVisible()
  // The list reloads after a capture, and a click while it re-renders can
  // miss the link it aimed at.
  await expect(spark).toHaveAttribute('aria-busy', 'false')
}
