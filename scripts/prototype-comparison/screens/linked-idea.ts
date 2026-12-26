import type {Page} from '@playwright/test'
import {KETTLE_TITLE} from '../../../e2e/kettle-title.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {getRelatedRows} from './get-related-rows.ts'
import {linkFirstRelatedIdea} from './link-first-related-idea.ts'

const removeLink = {
  name: 'Remove the Link',
  ...findOnBothSides((page: Page) =>
    page.getByRole('button', {name: 'Remove the Link', exact: true})
  )
}

/** Links a related Idea and opens it again. */
const linkAndOpenAgain = async (page: Page, title: string): Promise<void> => {
  await linkFirstRelatedIdea(page, title)
  await getRelatedRows(page).first().click()
  await page
    .getByRole('button', {name: 'Remove the Link', exact: true})
    .waitFor()
}

/** A related Idea over the capture form that is linked already. */
export const linkedIdeaScreen: ComparedScreen = {
  name: 'linked-idea',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await linkAndOpenAgain(page, `Second ${KETTLE_TITLE}`)
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await linkAndOpenAgain(page, 'Holiday cord')
  },
  parts: [
    {
      name: 'Chosen kind of Link',
      app: '.alx-dialog-idea [aria-pressed=true]',
      prototype: '.look [aria-pressed=true]',
      below: 'window',
      leaveOut: ['space above']
    },
    {
      ...removeLink,
      below: 'Last kind of Link'
    },
    {
      name: 'Last kind of Link',
      app: '.alx-dialog-idea alx-link-type-choice button:last-child',
      prototype: '.look .rels button:last-child',
      alongside: 'Chosen kind of Link'
    },
    {
      name: 'Icon of Remove the Link',
      app: '.alx-dialog-idea .alx-dialog-actions button:first-child svg',
      prototype: '.look .acts button:first-child svg',
      alongside: 'Remove the Link'
    }
  ]
}
