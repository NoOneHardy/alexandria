import type {Page} from '@playwright/test'
import {openNewIdea} from './open-new-idea.ts'
import {proposeCoreStatement} from './propose-core-statement.ts'

export async function logInAndOpenProposedIdea(
  page: Page,
  proposed: Parameters<typeof proposeCoreStatement>[1],
  run: string
): Promise<void> {
  await openNewIdea(page, run)
  await proposeCoreStatement(page, proposed)
}
