import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const moveOn = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await page.getByText('The change was not saved.').waitFor()
}

/** A move that failed, said beside its button. */
export const ideaNotMovedScreen: ComparedScreen = {
  name: 'idea-not-moved',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await page.route('**/stage', (route) => route.fulfill({status: 500}))
    await moveOn(page)
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'The next change is not saved')
    await moveOn(page)
  },
  parts: [
    {
      name: 'Last met requirement',
      below: 'window',
      app: '.gates li:last-child .met',
      prototype: '.gates .ok:last-child'
    },
    ...buildTroubleParts('Last met requirement', 'Try again'),
    {
      name: 'Move to the next stage',
      below: 'What failed',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Move to Shaped', exact: true})
      )
    }
  ]
}
