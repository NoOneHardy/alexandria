import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openIdeaRow} from './open-idea-row.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Problems')
  await page.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  await page.getByRole('searchbox').waitFor()
}

/** The search for a Problem to link to an Idea. */
export const ideaProblemFormScreen: ComparedScreen = {
  name: 'idea-problem-form',
  design: 'problems',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    {
      name: 'Form',
      below: 'window',
      app: '.alx-open-form',
      prototype: '.edit',
      leaveOut: ['space above', 'height']
    },
    {
      name: 'Label',
      alongside: 'Form',
      app: '.alx-open-form label',
      prototype: '.edit label'
    },
    {
      name: 'Field',
      below: 'Label',
      app: '.alx-open-form input',
      prototype: '.edit input'
    },
    {
      name: 'List',
      below: 'Field',
      app: '.alx-matches',
      prototype: '.picks',
      leaveOut: ['height']
    },
    {
      name: 'First Problem',
      alongside: 'List',
      app: '.alx-match',
      prototype: '.picks button',
      leaveOut: ['height']
    },
    {
      name: 'Title of the first Problem',
      alongside: 'First Problem',
      app: '.alx-match-title',
      prototype: '.picks b',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Statement of the first Problem',
      alongside: 'First Problem',
      app: '.alx-match-note',
      prototype: '.picks small',
      leaveOut: [
        'width',
        'height',
        'distance from the top of the part beside it'
      ]
    },
    {
      name: 'Count',
      below: 'List',
      app: '.alx-open-form .alx-no-match',
      prototype: '.edit > .hint',
      leaveOut: ['width']
    },
    {
      name: 'Cancel',
      below: 'Count',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Cancel', exact: true})
      )
    }
  ]
}
