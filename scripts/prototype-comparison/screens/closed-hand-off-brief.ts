import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'

const closeBrief = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Hand-off Brief'}).first().click()
}

/** The row whose name is longer than the others, closed. */
export const closedHandOffBriefScreen: ComparedScreen = {
  name: 'closed-hand-off-brief',
  design: 'graduate-an-idea',
  appAddress: ({readyIdea}) => readyIdea,
  prepareApp: closeBrief,
  prototypeAddress: '#/idea/lantern',
  preparePrototype: closeBrief,
  parts: [
    {
      name: 'Row',
      app: (page) => page.locator('alx-summary-row').first(),
      prototype: '#sec-brief',
      below: 'window',
      // The stage card above it differs, see the state "ready-idea".
      leaveOut: ['space above']
    },
    {
      name: 'Name of the row',
      alongside: 'Row',
      app: (page) =>
        page
          .locator('alx-summary-row')
          .first()
          .getByText('Hand-off Brief', {exact: true}),
      prototype: '#sec-brief .tt'
    },
    {
      name: 'Summary of the row',
      alongside: 'Row',
      app: (page) =>
        page.locator('alx-summary-row').first().locator('.summary'),
      prototype: '#sec-brief .sum'
    }
  ]
}
