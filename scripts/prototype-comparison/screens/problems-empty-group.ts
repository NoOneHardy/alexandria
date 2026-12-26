import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {deleteInPrototype} from './delete-in-prototype.ts'
import {buildProblemsParts} from './build-problems-parts.ts'

const chooseWithoutIdeas = (page: Page): Promise<void> =>
  page
    .getByRole('group', {name: 'Groups of Problems', exact: true})
    .getByRole('button', {name: 'No Ideas yet'})
    .click()

const serveProblemsWithIdeas = async (page: Page): Promise<void> => {
  await page.route('**/api/problems', async (route) => {
    const response = await route.fetch()
    const problems = (await response.json()) as {title: string}[]
    await route.fulfill({
      response,
      json: problems.filter(({title}) => title !== 'Bored on the train')
    })
  })
  await page.reload()
  await chooseWithoutIdeas(page)
}

const deleteProblemsWithoutIdeas = async (page: Page): Promise<void> => {
  await chooseWithoutIdeas(page)
  const problems = await page
    .locator('a.prow')
    .evaluateAll((links: HTMLAnchorElement[]) => links.map(({href}) => href))
  for (const problem of problems) {
    await page.goto(problem)
    await deleteInPrototype(page, 'Problem')
  }
  await page.locator('.empty').waitFor()
}

/** "No Ideas yet" is chosen, and every Problem has an Idea. */
export const problemsEmptyGroupScreen: ComparedScreen = {
  name: 'problems-empty-group',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: serveProblemsWithIdeas,
  prototypeAddress: '#/problems',
  preparePrototype: deleteProblemsWithoutIdeas,
  parts: [
    ...buildProblemsParts('last'),
    {name: 'Message', ...findOnBothSides('.empty p'), below: 'Chosen group'},
    {
      name: 'Show all Problems',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Show all Problems', exact: true})
      ),
      below: 'Message'
    }
  ]
}
