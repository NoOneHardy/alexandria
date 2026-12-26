import type {Page} from '@playwright/test'
import {chooseFromProblemMenu} from '../../../e2e/choose-from-problem-menu.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'

const serveSecondIdea = async (page: Page): Promise<void> => {
  const problemId = new URL(page.url()).pathname.split('/').at(-1)
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as Record<string, unknown>[]
    const idea = ideas.find(({problems}) =>
      (problems as {id: string}[]).some(({id}) => id === problemId)
    )
    await route.fulfill({
      response,
      json: [...ideas, {...idea, id: 'second', title: 'Tea cosy'}]
    })
  })
  await page.reload()
}

const review = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'Review these Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: 'Back to the Problem'}).waitFor()
}

/** The list of Ideas with those of one Problem, from every group. */
export const ideasOfProblemScreen: ComparedScreen = {
  name: 'ideas-of-problem',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: async (page) => {
    await serveSecondIdea(page)
    await chooseFromProblemMenu(page, 'Delete …')
    await review(page)
  },
  prototypeAddress: '#/problem/p5',
  preparePrototype: async (page, size) => {
    await openProblemMenuEntry('Delete …').preparePrototype(page, size)
    await review(page)
  },
  parts: [
    {
      name: 'Title',
      below: 'window',
      ...findOnBothSides('main h1'),
      leaveOut: ['width', 'height']
    },
    {
      name: 'Way back',
      below: 'window',
      ...findOnBothSides((page) =>
        page.getByRole('link', {name: 'Back to the Problem', exact: true})
      ),
      // How long the Title before it is.
      leaveOut: ['space above']
    },
    {
      name: 'Icon of the way back',
      alongside: 'Way back',
      app: '.about .alx-button-back svg',
      prototype: '.about .back svg'
    },
    {
      name: 'Search',
      below: 'Way back',
      ...findOnBothSides('.search input')
    },
    {
      name: 'Chosen group',
      below: 'Search',
      ...findOnBothSides((page) =>
        page
          .getByRole('group', {name: 'Groups of Ideas', exact: true})
          .getByRole('button', {pressed: true})
      ),
      leaveOut: ['width'],
      onlyOn: 'desktop'
    },
    {
      name: 'First Idea',
      below: 'Search',
      app: 'alx-idea-row',
      prototype: '.tiles > li a',
      // The app draws the Building in an element of its own, so the Title
      // below shows the space beside it.
      leaveOut: ['space above', 'space beside the icon']
    },
    {
      name: 'Title of the first Idea',
      alongside: 'First Idea',
      app: 'alx-idea-row .title',
      prototype: '.tiles > li b',
      leaveOut: ['width']
    }
  ]
}
