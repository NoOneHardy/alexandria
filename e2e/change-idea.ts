import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import {sendToApi} from './send-to-api.ts'

/**
 * Changes an Idea without showing it and answers with the changed one, which
 * the next change starts from. `part` is the address below that of the Idea.
 */
export async function changeIdea(
  page: Page,
  {id, version}: Idea,
  method: 'POST' | 'PUT',
  part: string,
  change: Record<string, unknown> = {}
): Promise<Idea> {
  return sendToApi<Idea>(page, method, `/api/ideas/${id}/${part}`, {
    ...change,
    version
  })
}
