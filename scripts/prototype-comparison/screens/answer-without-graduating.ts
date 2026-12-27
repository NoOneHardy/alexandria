import type {Page} from '@playwright/test'
import type {Idea} from '@alexandria/common/idea-schema'
import {writeHandOffBrief} from '@alexandria/common/write-hand-off-brief'

/**
 * Lets an Idea Graduate in the app alone: it is the same on every picture, so
 * its Graduation never reaches the backend.
 */
export async function answerWithoutGraduating(page: Page): Promise<void> {
  await page.route('**/api/ideas/*/graduate', async (route) => {
    const [, ideaId = ''] = /ideas\/([^/]+)\//.exec(route.request().url()) ?? []
    const {link} = route.request().postDataJSON() as {link: string}
    const response = await page.request.get(`/api/ideas/${ideaId}`)
    const idea = (await response.json()) as Idea
    const graduated = {...idea, graduationLink: link}
    await route.fulfill({
      json: {
        ...graduated,
        version: idea.version + 1,
        stage: 'graduated',
        handOffBrief: writeHandOffBrief(graduated),
        contributions: idea.contributions.concat(
          idea.contributions.slice(-1).map((contribution) => ({
            ...contribution,
            id: 'graduated',
            kind: 'graduated',
            body: link
          }))
        )
      }
    })
  })
}
