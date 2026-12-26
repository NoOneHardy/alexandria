import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const focusWayToList = async (page: Page, size: string): Promise<void> => {
  if (size === 'phone') return
  await page.getByRole('button', {name: 'Back to the list'}).focus()
}

/** The way from the opened Problem back to the list, which only the keyboard shows. */
export const problemWayToListScreen: ComparedScreen = {
  name: 'problem-way-to-list',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: focusWayToList,
  prototypeAddress: '#/problem/p20',
  preparePrototype: focusWayToList,
  parts: [
    {
      name: 'Back to the list',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Back to the list'})
      ),
      below: 'window',
      onlyOn: 'desktop'
    },
    {
      name: 'Icon of Back to the list',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Back to the list'}).locator('svg')
      ),
      alongside: 'Back to the list',
      onlyOn: 'desktop'
    },
    {
      name: 'Title',
      app: '.title',
      prototype: '.ptitle',
      below: 'Back to the list',
      leaveOut: ['height'],
      onlyOn: 'desktop'
    }
  ]
}
