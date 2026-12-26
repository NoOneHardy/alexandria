import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const openSearch = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'Link an existing Idea', exact: true})
    .click()
  await page
    .getByRole('searchbox', {name: 'Which Idea addresses it?'})
    .waitFor()
}

/** The search for an Idea to link to a Problem, with the likely ones first. */
export const problemLinkFormScreen: ComparedScreen = {
  name: 'problem-link-form',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page) => {
    await openSearch(page)
    await page.locator('.alx-match').first().waitFor()
  },
  prototypeAddress: '#/problem/p28',
  preparePrototype: openSearch,
  parts: [
    {
      name: 'Form',
      below: 'window',
      app: '.alx-open-form',
      prototype: '.linkidea',
      leaveOut: ['space above', 'height']
    },
    {
      name: 'Label',
      alongside: 'Form',
      app: '.alx-open-form label',
      prototype: '.linkidea label'
    },
    {
      name: 'Field',
      below: 'Label',
      app: '.alx-open-form input',
      prototype: '.linkidea input'
    },
    {
      name: 'List',
      below: 'Field',
      app: '.alx-matches',
      prototype: '.picks',
      leaveOut: ['height']
    },
    {
      name: 'First Idea',
      alongside: 'List',
      app: '.alx-match',
      prototype: '.picks button'
    },
    {
      name: 'Drawing of the first Idea',
      alongside: 'First Idea',
      app: '.alx-match svg',
      prototype: '.picks svg',
      leaveOut: ['icon color', 'icon line width', 'icon line ends']
    },
    {
      name: 'Title of the first Idea',
      alongside: 'First Idea',
      app: '.alx-match-title',
      prototype: '.picks b',
      leaveOut: ['width']
    },
    {
      name: 'Why the first Idea is likely',
      alongside: 'First Idea',
      app: '.alx-match-note',
      prototype: '.picks small',
      leaveOut: ['width']
    },
    {
      name: 'Cancel',
      below: 'List',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Cancel', exact: true})
      )
    }
  ]
}
