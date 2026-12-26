import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildMessageParts} from './build-message-parts.ts'
import {findSheet} from './find-sheet.ts'
import {typeProblem} from './type-problem.ts'

const getAction = (name: string) =>
  findOnBothSides((page) => page.getByRole('button', {name, exact: true}))

const add = async (page: Page): Promise<void> => {
  await typeProblem(page, 'Violin stand slips')
  await findSheet(page)
    .getByRole('button', {name: 'Add Problem', exact: true})
    .click()
  await page.getByRole('button', {name: 'Add another', exact: true}).waitFor()
}

/** The message after a Problem was added, with the ways on. */
export const problemAddedScreen: ComparedScreen = {
  name: 'problem-added',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    // Every size and mode adds it, and the list is compared as well.
    await page.route('**/api/problems', async (route) => {
      const request = route.request()
      if (request.method() !== 'POST') {
        await route.fallback()
        return
      }
      const input = request.postDataJSON() as object
      await route.fulfill({
        status: 201,
        json: {id: 'violin', version: 1, ...input}
      })
    })
    await openAddProblem(page)
    await add(page)
  },
  prototypeAddress: '#/add-problem',
  preparePrototype: add,
  parts: buildMessageParts([
    {
      name: 'First action',
      alongside: 'Message',
      ...getAction('Open the Problem'),
      leaveOut: ['distance from the left']
    },
    {
      name: 'Second action',
      alongside: 'Message',
      after: 'First action',
      ...getAction('Add another')
    }
  ])
}
