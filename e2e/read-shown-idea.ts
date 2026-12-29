import {expect, type Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'

/** Reads the Idea whose page is open from the API. */
export async function readShownIdea(page: Page): Promise<Idea> {
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  const response = await page.request.get(`/api${new URL(page.url()).pathname}`)
  expect(response.status()).toBe(200)
  return (await response.json()) as Idea
}
