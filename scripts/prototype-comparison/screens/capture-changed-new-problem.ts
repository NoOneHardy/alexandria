import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {linkNewProblem} from './link-new-problem.ts'
import {newProblemParts} from './new-problem-parts.ts'

const change = async (page: Page): Promise<void> => {
  await linkNewProblem(page)
  await page.getByRole('button', {name: 'Change zzz', exact: true}).click()
}

const findButton = (name: string) =>
  findOnBothSides((page) =>
    page
      .locator('alx-new-problem, .newprob')
      .getByRole('button', {name, exact: true})
  )

/** A new Problem that is linked already is changed before the Idea is captured. */
export const captureChangedNewProblemScreen: ComparedScreen = {
  name: 'capture-changed-new-problem',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await change(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: change,
  parts: [
    ...newProblemParts.filter(
      ({name}) => name !== 'Back' && name !== 'Add and link'
    ),
    {name: 'Cancel', ...findButton('Cancel'), below: 'Statement'},
    {
      name: 'Keep the change',
      ...findButton('Keep the change'),
      below: 'Statement',
      after: 'Cancel'
    }
  ]
}
