import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const proposals = {
  design: 'merge-ideas',
  appAddress: () => '/proposals',
  prototypeAddress: '#/proposals'
} satisfies Partial<ComparedScreen>

const titlePart: ComparedPart = {
  name: 'Title',
  below: 'window',
  ...findOnBothSides('main h1')
}

const summaryPart: ComparedPart = {
  name: 'How many wait',
  below: 'Title',
  app: '.page > .alx-muted',
  prototype: '.props > div p.muted, .props > p.muted'
}

// On both sides its Title takes two lines on the phone.
const findMergeRow = {
  app: (page: Page) =>
    page.locator('.page li a').filter({hasText: 'Merge into'}).first(),
  prototype: (page: Page) =>
    page.locator('.plist2 a').filter({hasText: 'Fridge that writes'})
}

const buildPartOfRow = (
  name: string,
  app: string,
  prototype: string,
  leaveOut: ComparedPart['leaveOut'] = []
): ComparedPart => ({
  name,
  alongside: 'Merge',
  app: (page) => findMergeRow.app(page).locator(app).first(),
  prototype: (page) => findMergeRow.prototype(page).locator(prototype).first(),
  leaveOut
})

const loadAgainWithoutProposals =
  (answer: 'none' | 'failure') =>
  async (page: Page): Promise<void> => {
    await page.route('**/api/proposals?*', (route) =>
      answer === 'none' ? route.fulfill({json: []}) : route.abort()
    )
    await page.reload()
    await page.waitForLoadState('networkidle')
  }

/** The list of open Proposals in each of its states. */
export const proposalsScreens: readonly ComparedScreen[] = [
  {
    ...proposals,
    name: 'proposals',
    parts: [
      titlePart,
      summaryPart,
      {
        name: 'List',
        below: 'How many wait',
        app: '.page ul',
        prototype: '.plist2',
        leaveOut: ['height']
      },
      {
        name: 'Merge',
        below: 'window',
        ...findMergeRow,
        leaveOut: ['space above']
      },
      buildPartOfRow('Its Buildings', '.buildings', '.arts'),
      buildPartOfRow('Its first Building', '.buildings svg', '.arts svg'),
      buildPartOfRow('What it proposes', '.title', '.tx b', ['width']),
      buildPartOfRow('Its Ideas', '.detail', '.cs1', ['width']),
      buildPartOfRow('Who proposed it when', '.origin', 'small.muted', [
        'width',
        'distance from the left'
      ])
    ]
  },
  {
    ...proposals,
    name: 'proposals-none',
    prepareApp: loadAgainWithoutProposals('none'),
    preparePrototype: (page) => showPrototypeState(page, 'Nothing needs you'),
    parts: [titlePart, summaryPart]
  },
  {
    ...proposals,
    name: 'proposals-not-loaded',
    prepareApp: loadAgainWithoutProposals('failure'),
    preparePrototype: (page) =>
      showPrototypeState(page, 'Only the Proposals can’t be loaded'),
    parts: [titlePart, ...buildTroubleParts('Title', 'Try again')]
  }
]
