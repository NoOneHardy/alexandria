import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const {prepareApp, preparePrototype} = openProblemMenuEntry(
  'Rewrite the statement'
)

const saveStatement = async (page: Page): Promise<void> => {
  await page
    .getByRole('textbox', {name: 'Statement', exact: true})
    .fill('Every task takes twice as long')
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
  await page.getByText('Interrupted all day').waitFor()
}

/** An Agent renamed the Problem before the person rewrote its statement. */
export const problemChangedScreen: ComparedScreen = {
  name: 'problem-changed',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: async (page, size) => {
    await prepareApp(page, size)
    await page.route('**/api/problems/*', (route) =>
      route.fulfill({
        status: 409,
        json: {type: 'about:blank', title: 'Version conflict', status: 409}
      })
    )
    const problemId = new URL(page.url()).pathname.split('/').at(-1)
    await page.route('**/api/problems', async (route) => {
      const response = await route.fetch()
      const problems = (await response.json()) as {id: string}[]
      await route.fulfill({
        response,
        json: problems.map((problem) =>
          problem.id === problemId
            ? {...problem, title: 'Interrupted all day', version: 2}
            : problem
        )
      })
    })
    await saveStatement(page)
  },
  prototypeAddress: '#/problem/p20',
  preparePrototype: async (page, size) => {
    await showPrototypeState(page, 'An agent renamed the Problem')
    await preparePrototype(page, size)
    await saveStatement(page)
  },
  parts: [
    {
      name: 'Field',
      ...findOnBothSides('main form textarea'),
      below: 'window',
      // The Title above it may wrap.
      leaveOut: ['space above']
    },
    ...buildTroubleParts('Field', 'Load the new version')
  ]
}
