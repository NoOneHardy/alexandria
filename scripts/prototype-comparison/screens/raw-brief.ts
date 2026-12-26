import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const showMarkdown = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'Show the Markdown', exact: true})
    .click()
}

/** The Hand-off Brief as Markdown. */
export const rawBriefScreen: ComparedScreen = {
  name: 'raw-brief',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: showMarkdown,
  prototypeAddress: '#/idea/pencil',
  preparePrototype: showMarkdown,
  parts: [
    {
      name: 'Markdown',
      below: 'window',
      ...findOnBothSides('main pre'),
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Show it formatted',
      below: 'Markdown',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Show it formatted', exact: true})
      )
    }
  ]
}
