import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const TOO_LOW_FOR_SIMILAR_PROBLEMS = 360

const getJump = (page: Page) =>
  findSheet(page).getByRole('button', {name: /^\d similar$/})

const typeTitle = async (page: Page, title: string): Promise<void> => {
  await page.setViewportSize({
    width: page.viewportSize()?.width ?? 0,
    height: TOO_LOW_FOR_SIMILAR_PROBLEMS
  })
  await page.getByLabel('Title', {exact: true}).fill(title)
  await getJump(page).waitFor()
}

/** The similar Problems are out of sight, so the head says how many there are. */
export const addProblemSimilarBelowScreen: ComparedScreen = {
  name: 'add-problem-similar-below',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
    await typeTitle(page, 'Bored on a long train')
  },
  prototypeAddress: '#/add-problem',
  preparePrototype: async (page) => {
    await typeTitle(page, 'Forgotten medicine again')
  },
  parts: [
    sheetHeadPart,
    {
      name: 'Similar Problems out of sight',
      ...findOnBothSides(getJump),
      alongside: 'Head of the sheet',
      // How many there are depends on the example.
      leaveOut: ['width', 'distance from the left']
    },
    {
      name: 'Icon of the similar Problems out of sight',
      ...findOnBothSides((page) => getJump(page).locator('svg')),
      alongside: 'Similar Problems out of sight'
    }
  ]
}
