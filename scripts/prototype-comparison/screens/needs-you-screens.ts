import type {Page} from '@playwright/test'
import {KETTLE_ANSWER} from '../../../e2e/kettle-answer.ts'
import {KETTLE_TITLE} from '../../../e2e/kettle-title.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {changeParts} from '../change-parts.ts'
import {buildCardActionParts} from './build-card-action-parts.ts'
import {buildCardParts} from './build-card-parts.ts'
import {showInCard} from './show-in-card.ts'
import {showPrototypeState} from './show-prototype-state.ts'

type ServedIdea = Record<string, unknown>

const buildCardScreen = (
  name: string,
  {app, prototype}: {app: string; prototype: string},
  parts: ComparedPart[],
  goOn?: (page: Page) => Promise<void>
): ComparedScreen => ({
  name,
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await showInCard(page, app)
    await goOn?.(page)
  },
  prototypeAddress: '#/',
  preparePrototype: async (page) => {
    await showInCard(page, prototype)
    await goOn?.(page)
  },
  parts
})

const blockedIdea = {app: `${KETTLE_TITLE} blocked`, prototype: 'Pantry Clock'}

const questionPart: ComparedPart = {
  name: 'Question or Assumption',
  app: '.lead-text',
  prototype: '.lead .q',
  below: 'Heading of the decision',
  leaveOut: ['width', 'height']
}

const openAnswer = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Answer', exact: true}).click()
  await page.getByRole('button', {name: 'Save answer', exact: true}).waitFor()
}

const answerWithoutSaving = async (page: Page): Promise<void> => {
  // The Idea is the same on every picture, so its answer never reaches the
  // backend.
  await page.route('**/api/ideas/*/questions/*/answer', async (route) => {
    const [, ideaId] = /ideas\/([^/]+)\//.exec(route.request().url()) ?? []
    const response = await page.request.get(`/api/ideas/${ideaId ?? ''}`)
    const idea = (await response.json()) as ServedIdea
    await route.fulfill({
      json: {
        ...idea,
        version: Number(idea['version']) + 1,
        missingRequirements: ['scale'],
        assumptions: [],
        questions: (idea['questions'] as ServedIdea[]).map((question) => ({
          ...question,
          answer: KETTLE_ANSWER
        }))
      }
    })
  })
  await openAnswer(page)
  await page.getByRole('textbox', {name: 'Answer: '}).fill(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await page.getByText('Still missing for').waitFor()
}

const serveNothingThatNeedsAnyone = async (page: Page): Promise<void> => {
  await page.route('**/api/proposals?*', (route) => route.fulfill({json: []}))
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as ServedIdea[]
    await route.fulfill({
      response,
      json: ideas.filter(({stage}) => stage === 'shelved')
    })
  })
  await page.reload()
  await page.getByText('Nothing needs you right now').waitFor()
}

/** The card that leads the start page, with each decision it can hold. */
export const needsYouScreens: readonly ComparedScreen[] = [
  buildCardScreen('needs-you-question', blockedIdea, [
    ...buildCardParts(),
    {
      name: 'Icon of the decision',
      app: 'alx-needs-you-card h2 svg',
      prototype: '.lead h2 svg',
      alongside: 'Heading of the decision'
    },
    questionPart,
    ...buildCardActionParts({
      action: 'Answer',
      belowOnDesktop: 'Question or Assumption'
    })
  ]),
  buildCardScreen(
    'needs-you-answer-form',
    blockedIdea,
    [
      ...buildCardParts(),
      {
        name: 'Form',
        app: 'alx-needs-you-card form',
        prototype: '.lead form',
        below: 'Heading of the decision',
        leaveOut: ['height']
      },
      // How much stands above it depends on the texts.
      ...changeParts(
        buildCardActionParts({
          action: 'Save answer',
          belowOnDesktop: 'Heading of the decision'
        }),
        {'Save answer': {leaveOut: ['space above']}}
      )
    ],
    openAnswer
  ),
  buildCardScreen(
    'needs-you-missing',
    blockedIdea,
    [
      ...buildCardParts(),
      {
        name: 'Missing requirement',
        app: 'alx-needs-you-card .alx-requirement',
        prototype: '.lead .todo',
        below: 'Heading of the decision'
      },
      {
        name: 'Arrow of the missing requirement',
        app: 'alx-needs-you-card .alx-requirement svg',
        prototype: '.lead .todo svg',
        alongside: 'Missing requirement'
      }
    ],
    answerWithoutSaving
  ),
  buildCardScreen(
    'needs-you-move',
    {app: KETTLE_TITLE, prototype: 'Holiday Drip'},
    [
      ...buildCardParts(),
      ...buildCardActionParts({
        action: 'Move to Shaped',
        belowOnDesktop: 'Heading of the decision'
      })
    ]
  ),
  buildCardScreen(
    'needs-you-refuted',
    {app: `${KETTLE_TITLE} refuted`, prototype: 'Bench Timer'},
    [
      ...buildCardParts(),
      {
        name: 'Icon of the decision',
        app: 'alx-needs-you-card h2 svg',
        prototype: '.lead h2 svg',
        alongside: 'Heading of the decision'
      },
      questionPart,
      {
        name: 'Note',
        app: 'alx-needs-you-card .decision > .alx-muted',
        prototype: '.lead .task > p.muted',
        below: 'Question or Assumption',
        leaveOut: ['width', 'height']
      },
      {
        name: 'How long it stays',
        app: '.until',
        prototype: '.lead .task small',
        below: 'Note',
        leaveOut: ['width', 'height']
      },
      ...buildCardActionParts({
        action: 'Open the Idea',
        belowOnDesktop: 'How long it stays'
      }),
      {
        name: 'Shelve',
        ...findOnBothSides((page) =>
          page.getByRole('button', {name: 'Shelve', exact: true})
        ),
        alongside: 'Open the Idea',
        after: 'Open the Idea',
        onlyOn: 'desktop'
      }
    ]
  ),
  buildCardScreen(
    'needs-you-merge',
    {
      app: 'Bedtime lamp and Sunrise curtain',
      prototype:
        'Repair Evening and Spare Parts Library for kitchen devices older than ten years'
    },
    [
      ...buildCardParts(),
      {
        name: 'What would become of the Ideas',
        app: 'alx-needs-you-card .decision > p',
        prototype: '.lead .proposal > p',
        below: 'Heading of the decision',
        leaveOut: ['width', 'height'],
        onlyOn: 'desktop'
      },
      // How much stands above it depends on the texts.
      ...changeParts(
        buildCardActionParts({
          action: 'Open in Proposals',
          belowOnDesktop: 'Heading of the decision'
        }),
        {'Open in Proposals': {leaveOut: ['space above']}}
      )
    ]
  ),
  buildCardScreen(
    'needs-you-proposal',
    {app: `${KETTLE_TITLE} graduated`, prototype: 'Pencil Subscription'},
    [
      ...buildCardParts(),
      {
        name: 'Address of the Building',
        ...findOnBothSides('.growth .alx-address-plate, .growth .plate'),
        alongside: 'Drawing of the stage'
      },
      {
        name: 'Changes',
        app: '.changes',
        prototype: '.diff',
        below: 'Heading of the decision',
        leaveOut: ['width', 'height'],
        onlyOn: 'desktop'
      },
      // How much stands above it depends on the texts.
      ...changeParts(
        buildCardActionParts({
          action: 'Approve or decide',
          belowOnDesktop: 'Heading of the decision'
        }),
        {'Approve or decide': {leaveOut: ['space above']}}
      )
    ]
  ),
  buildCardScreen(
    'needs-you-graduate',
    {app: `${KETTLE_TITLE} ready`, prototype: 'Focus Lantern'},
    [
      ...buildCardParts(),
      {
        name: 'Link to where the work continues',
        ...findOnBothSides('.lead input, alx-needs-you-card input'),
        below: 'Heading of the decision',
        leftToIssue: 513
      },
      {
        name: 'What goes along and what stays',
        ...findOnBothSides('.lead .goes'),
        below: 'Heading of the decision',
        leftToIssue: 513
      },
      {
        name: 'Address of the next Building',
        ...findOnBothSides('.next .alx-address-plate, .lead .plate'),
        alongside: 'Panel with the Buildings',
        leftToIssue: 513
      }
    ]
  ),
  {
    name: 'needs-you-nothing',
    design: 'graduate-an-idea',
    appAddress: () => '/ideas',
    prepareApp: serveNothingThatNeedsAnyone,
    prototypeAddress: '#/',
    preparePrototype: (page) => showPrototypeState(page, 'Nothing needs you'),
    parts: [
      {name: 'Card', app: '.alx-notice', prototype: '.lead', below: 'window'},
      {
        name: 'Title',
        ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
        below: 'window'
      },
      {
        name: 'Text',
        app: '.alx-notice p',
        prototype: '.lead p',
        below: 'Title'
      },
      {
        name: 'Search',
        ...findOnBothSides('.search input'),
        below: 'Card'
      }
    ]
  }
]
