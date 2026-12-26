import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {blockCopying} from '../../../e2e/block-copying.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const copy = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'Copy as Markdown', exact: true})
    .click()
  await page.getByText('Copying is blocked.').waitFor()
}

/** The browser refused to copy the Hand-off Brief. */
export const copyingBlockedScreen: ComparedScreen = {
  name: 'copying-blocked',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: async (page) => {
    await blockCopying(page)
    await copy(page)
  },
  prototypeAddress: '#/idea/pencil',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'Copying is blocked by the browser')
    await copy(page)
  },
  parts: [
    {
      name: 'Markdown',
      below: 'window',
      ...findOnBothSides('main pre'),
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Why it is not copied',
      below: 'Markdown',
      app: '.blocked',
      prototype: '.tools .hint.err'
    }
  ]
}
