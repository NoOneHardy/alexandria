import {openHistory} from '../../../e2e/open-history.ts'
import {serveLongHistory} from '../../../e2e/serve-long-history.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The end of a History with more changes than are shown at first. */
export const historyWithOlderScreen: ComparedScreen = {
  name: 'history-with-older',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: async (page) => {
    await serveLongHistory(page, 60)
    await page.reload()
    await openHistory(page)
    await page.getByRole('button', {name: /older/}).scrollIntoViewIfNeeded()
  },
  prototypeAddress: '#/idea/pantry',
  preparePrototype: async (page) => {
    await page.locator('.hist').click()
    await page
      .locator('.log')
      .getByRole('button', {name: /older/})
      .scrollIntoViewIfNeeded()
  },
  parts: [
    {
      name: 'Last change',
      below: 'window',
      app: '.log li:last-child >> nth=-1',
      prototype: '.log > :is(details, .ln1) >> nth=-1',
      leaveOut: [
        'space above',
        'height',
        'space inside left',
        'space inside top'
      ]
    },
    {
      name: 'Show older',
      below: 'Last change',
      ...findOnBothSides((page) =>
        page.locator('.log').getByRole('button', {name: /older/})
      )
    }
  ]
}
