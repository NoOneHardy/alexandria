import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openIdeaRow} from './open-idea-row.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Problems')
  await page.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  await page.getByRole('searchbox').waitFor()
  await page.getByRole('searchbox').fill('Nothing like it')
}

/** The search for a Problem to link when nothing matches. */
export const ideaProblemNoMatchScreen: ComparedScreen = {
  name: 'idea-problem-no-match',
  design: 'problems',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    {
      name: 'Field',
      below: 'window',
      app: '.alx-open-form input',
      prototype: '.edit input',
      leaveOut: ['space above']
    },
    {
      name: 'No match',
      below: 'Field',
      app: '.alx-open-form .alx-no-match',
      prototype: '.edit > .hint',
      // It names the arrow of #508 only once that is there.
      leaveOut: ['width', 'height']
    },
    {
      name: 'Cancel',
      below: 'No match',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Cancel', exact: true})
      )
    }
  ]
}
