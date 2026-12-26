import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {linkedIdeasParts} from './linked-ideas-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const {prepareApp, preparePrototype} = openProblemMenuEntry('Delete …')

/** An Idea was linked while the dialog was open. */
export const deleteProblemLinkedMeanwhileScreen: ComparedScreen = {
  name: 'delete-problem-linked-meanwhile',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page, size) => {
    const problemId = new URL(page.url()).pathname.split('/').at(-1)
    await prepareApp(page, size)
    await page.route('**/api/problems/*', (route) =>
      route.fulfill({
        status: 409,
        json: {type: 'about:blank', title: 'Still linked', status: 409}
      })
    )
    await page.route('**/api/ideas', async (route) => {
      const response = await route.fetch()
      const [idea, ...others] = (await response.json()) as object[]
      const problems = [{id: problemId, title: '', statement: ''}]
      await route.fulfill({
        response,
        json: [{...idea, mergedIntoTitle: null, problems}, ...others]
      })
    })
    await page
      .getByRole('button', {name: 'Delete for good', exact: true})
      .click()
    await page.locator('.linked-meanwhile').waitFor()
  },
  prototypeAddress: '#/problem/p28',
  preparePrototype: async (page, size) => {
    await showPrototypeState(page, 'An Idea is linked just before')
    await preparePrototype(page, size)
    await page
      .getByRole('button', {name: 'Delete for good', exact: true})
      .click()
  },
  parts: [
    ...linkedIdeasParts,
    {
      name: 'What happened meanwhile',
      below: 'Title of the dialog',
      app: '.linked-meanwhile',
      prototype: '.warnline'
    },
    {
      name: 'Icon of what happened meanwhile',
      alongside: 'What happened meanwhile',
      app: '.linked-meanwhile svg',
      prototype: '.warnline svg'
    },
    {
      name: 'What to do',
      below: 'What happened meanwhile',
      ...findOnBothSides((page) =>
        page.getByText('An Idea is still linked to it.')
      )
    }
  ]
}
