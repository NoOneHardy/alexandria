import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildCardParts} from './build-card-parts.ts'
import {buildMergeParts} from './build-merge-parts.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showInCard} from './show-in-card.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const proposal = {
  design: 'merge-ideas',
  appAddress: ({mergeProposal}) => mergeProposal,
  prototypeAddress: '#/merge/mp2'
} satisfies Partial<ComparedScreen>

const findButton = (name: string) =>
  findOnBothSides((page: Page) => page.getByRole('button', {name, exact: true}))

const press =
  (name: string) =>
  async (page: Page): Promise<void> => {
    await page.getByRole('button', {name, exact: true}).click()
  }

const headParts: ComparedPart[] = [
  {
    name: 'Way back',
    below: 'window',
    app: 'alx-merge-way-back a',
    prototype: '.back'
  },
  {
    name: 'Title of the view',
    below: 'Way back',
    ...findOnBothSides('main h1'),
    leaveOut: ['width']
  }
]

// The one of the prototype has a longer reason.
const reasonParts: ComparedPart[] = [
  {
    name: 'Reason',
    below: 'Title of the view',
    app: '.reason alx-long-text p',
    prototype: '.why .prose p',
    leaveOut: ['width', 'height']
  },
  {
    name: 'When it was proposed',
    below: 'Reason',
    app: '.proposed',
    prototype: '.why > small',
    leaveOut: ['width', 'height', 'space inside top']
  },
  {
    name: 'Merge these yourself',
    alongside: 'When it was proposed',
    ...findButton('Merge these yourself'),
    leaveOut: [
      'distance from the left',
      'distance from the top of the part beside it'
    ]
  }
]

const COMPARED_WITH_A_MERGE_BY_HAND = new Set([
  'Heading of the Ideas',
  'First Idea',
  'Ground of its Building',
  'Its Building',
  'Its Title',
  'Its stage and Idea Type',
  'Its Core Statement',
  'New Spark',
  'Ground of the new Spark',
  'Dashed Brick',
  'Starts as a Brick'
])

const comparisonParts: ComparedPart[] = buildMergeParts()
  .filter(({name}) => COMPARED_WITH_A_MERGE_BY_HAND.has(name))
  .map((part) =>
    part.name === 'Heading of the Ideas'
      ? {
          ...part,
          alongside: undefined,
          below: 'window',
          leaveOut: ['space above']
        }
      : part.name === 'Its Building'
        ? // The Ideas are at other stages.
          {...part, leaveOut: ['icon color']}
        : part
  )

const barPart: ComparedPart = {
  name: 'Bar with the buttons',
  below: 'window',
  app: '.actions',
  prototype: '.mbar',
  onlyOn: 'phone',
  leaveOut: ['space above']
}

const buildButtonParts = ([first, ...others]: [
  string,
  ...string[]
]): ComparedPart[] => [
  barPart,
  {
    name: first,
    below: 'window',
    ...findButton(first),
    leaveOut: ['space above']
  },
  ...others.map((name, index): ComparedPart => ({
    name,
    alongside: first,
    after: others[index - 1] ?? first,
    ...findButton(name)
  }))
]

const proposedParts: ComparedPart[] = [
  {
    name: 'Proposed Title',
    below: 'Ground of the new Spark',
    app: 'alx-proposed-spark .title',
    prototype: '.proposed .nt',
    leaveOut: ['height']
  },
  {
    name: 'Proposed Idea Type',
    below: 'Proposed Title',
    app: 'alx-proposed-spark .kind',
    prototype: '.proposed .kind'
  },
  {
    name: 'Its swatch',
    alongside: 'Proposed Idea Type',
    app: 'alx-proposed-spark .alx-swatch',
    prototype: '.proposed .swatch',
    leaveOut: ['background']
  },
  {
    name: 'Proposed Core Statement',
    below: 'Proposed Idea Type',
    app: 'alx-proposed-spark .core-statement',
    prototype: '.proposed .core',
    leaveOut: ['height']
  },
  {
    name: 'What it starts with',
    below: 'Proposed Core Statement',
    app: '.totals',
    prototype: '.tot',
    leaveOut: ['height']
  }
]

const editedParts: ComparedPart[] = [
  {
    name: 'Label of the Title',
    below: 'Ground of the new Spark',
    app: 'alx-title-field label',
    prototype: '.fields label',
    leaveOut: ['width']
  },
  {
    name: 'Title',
    below: 'Label of the Title',
    ...findOnBothSides((page) => page.getByLabel('Title', {exact: true}))
  },
  {
    name: 'Core Statement',
    below: 'Title',
    ...findOnBothSides((page) =>
      page.getByLabel('Core Statement', {exact: true})
    )
  },
  {
    name: 'What stays as proposed',
    below: 'Core Statement',
    app: 'alx-proposed-spark form > p',
    prototype: '.fixed'
  },
  {
    name: 'Why it stays',
    alongside: 'What stays as proposed',
    app: 'alx-proposed-spark .fixed',
    prototype: '.fixed small'
  },
  {
    name: 'Use this text',
    below: 'Its Core Statement',
    app: 'alx-merge-original .alx-link',
    prototype: '.or .lnk'
  }
]

const rejectParts: ComparedPart[] = [
  {
    name: 'Form',
    below: 'window',
    app: '.actions form',
    prototype: '.mbar .edit',
    leaveOut: ['space above']
  },
  {
    name: 'Reason',
    alongside: 'Form',
    ...findOnBothSides((page) => page.getByRole('textbox', {name: /^Reason/}))
  },
  {
    name: 'Hint',
    below: 'Reason',
    app: '.actions form .note .text',
    prototype: '.mbar .edit .hint',
    leaveOut: ['width']
  },
  {
    name: 'Reject for good',
    alongside: 'Form',
    ...findButton('Reject for good')
  },
  {
    name: 'Cancel',
    alongside: 'Reject for good',
    after: 'Reject for good',
    ...findButton('Cancel')
  }
]

const noticeParts: ComparedPart[] = [
  {
    name: 'Notice',
    below: 'window',
    app: '.alx-notice',
    prototype: '.lead.none',
    leaveOut: ['height']
  },
  {
    name: 'Title of the notice',
    alongside: 'Notice',
    ...findOnBothSides('main h1')
  },
  {
    name: 'Text of the notice',
    below: 'Title of the notice',
    app: '.alx-notice > p',
    prototype: '.lead.none > p',
    leaveOut: ['height']
  }
]

const buildTroubleInBar = (button: string): ComparedPart[] =>
  buildTroubleParts('Bar with the buttons', button).map((part) =>
    part.below === undefined
      ? part
      : {...part, below: undefined, alongside: part.below}
  )

const barWithTroublePart: ComparedPart = {
  name: 'Bar with the buttons',
  below: 'window',
  app: '.actions',
  prototype: '.mbar',
  leaveOut: ['height', 'space above']
}

const cardParts: ComparedPart[] = [
  ...buildCardParts()
    .filter(({name}) => name !== 'Core Statement')
    .map((part) =>
      part.name === 'Heading of the decision'
        ? {...part, leaveOut: ['width'] as const}
        : part
    ),
  {
    name: 'Buildings of the Ideas',
    alongside: 'Panel with the Buildings',
    app: '.growth .originals',
    prototype: '.growth .row-b',
    leaveOut: ['distance from the top of the part beside it']
  },
  {
    name: 'Arrow between the Buildings',
    alongside: 'Buildings of the Ideas',
    app: '.growth .arrow svg',
    prototype: '.growth .ain > .icon',
    leaveOut: ['distance from the left']
  },
  {
    name: 'Brick',
    alongside: 'Buildings of the Ideas',
    app: '.growth figure:last-of-type svg',
    prototype: '.growth figure.to svg',
    leaveOut: ['distance from the left']
  },
  {
    name: 'What becomes of the Ideas',
    alongside: 'Panel with the Buildings',
    app: '.growth .note',
    prototype: '.growth figcaption small',
    onlyOn: 'desktop',
    leaveOut: [
      'distance from the left',
      'distance from the top of the part beside it'
    ]
  }
]

const cardTextParts: ComparedPart[] = [
  ...proposedParts
    .filter(({name}) => name !== 'What it starts with')
    .map((part): ComparedPart =>
      part.name === 'Proposed Title'
        ? {
            ...part,
            alongside: undefined,
            below: 'Heading of the decision'
          }
        : part.name === 'Proposed Idea Type'
          ? {...part, leaveOut: ['width']}
          : part
    ),
  {
    name: 'Reason',
    below: 'Proposed Core Statement',
    app: 'alx-needs-you-merge .reason',
    prototype: '.mcard .rs',
    leaveOut: ['height']
  }
]

const cardBalanceParts: ComparedPart[] = [
  {
    name: 'Goes along',
    below: 'Reason',
    app: 'alx-needs-you-merge dt:first-of-type',
    prototype: '.bal dt:first-of-type'
  },
  {
    name: 'What goes along',
    alongside: 'Goes along',
    app: 'alx-needs-you-merge dd:first-of-type',
    prototype: '.bal dd:first-of-type'
  },
  {
    name: 'Stays behind',
    below: 'Goes along',
    app: 'alx-needs-you-merge dt:last-of-type',
    prototype: '.bal dt:last-of-type',
    leaveOut: ['height']
  }
]

const buildCardButtonParts = (
  first: string,
  ...others: string[]
): ComparedPart[] => [
  {
    name: first,
    below: 'window',
    ...findButton(first),
    leaveOut: ['space above']
  },
  ...others.map((name, index): ComparedPart => ({
    name,
    alongside: first,
    after: others[index - 1] ?? first,
    ...findButton(name)
  })),
  {
    name: 'Compare in the merge view',
    alongside: first,
    after: others.at(-1) ?? first,
    ...findOnBothSides((page) =>
      page.getByRole('link', {name: 'Compare in the merge view', exact: true})
    )
  }
]

const card = {
  design: 'merge-ideas',
  appAddress: () => '/ideas',
  prototypeAddress: '#/'
} satisfies Partial<ComparedScreen>

const showAppCard = (page: Page): Promise<void> =>
  showInCard(page, 'Bedtime lamp and Sunrise curtain')
const showPrototypeCard = (page: Page): Promise<void> =>
  showInCard(page, 'Tool Tree and Lending app for the whole neighbourhood')

const onDesktop = (parts: ComparedPart[]): ComparedPart[] =>
  parts.map((part) => ({...part, onlyOn: 'desktop'}))

const editInCard = async (page: Page, size: string): Promise<void> => {
  if (size === 'desktop') await press('Edit first')(page)
}

/** A Merge that an Agent proposes in each of its states, also in the card that leads the start page. */
export const mergeProposalScreens: readonly ComparedScreen[] = [
  {
    ...card,
    name: 'needs-you-merge',
    prepareApp: showAppCard,
    preparePrototype: showPrototypeCard,
    parts: [
      ...cardParts,
      ...onDesktop([
        ...cardTextParts,
        ...cardBalanceParts,
        ...buildCardButtonParts('Approve Merge …', 'Edit first', 'Reject …')
      ]),
      {
        name: 'New Spark',
        below: 'Heading of the decision',
        app: '.decision > p',
        prototype: '.lead .task > p',
        onlyOn: 'phone',
        leaveOut: ['width', 'height']
      },
      {
        name: 'Read and decide',
        below: 'New Spark',
        ...findOnBothSides((page) =>
          page.getByRole('link', {name: 'Read and decide', exact: true})
        ),
        onlyOn: 'phone'
      }
    ]
  },
  {
    ...card,
    name: 'needs-you-merge-edited',
    prepareApp: async (page, size) => {
      await showAppCard(page)
      await editInCard(page, size)
    },
    preparePrototype: async (page, size) => {
      await showPrototypeCard(page)
      await editInCard(page, size)
    },
    parts: [
      ...cardParts,
      ...onDesktop([
        ...editedParts
          .filter(({name}) => name !== 'Use this text')
          .map((part): ComparedPart =>
            part.name === 'Label of the Title'
              ? {
                  ...part,
                  alongside: undefined,
                  below: 'Heading of the decision'
                }
              : part
          ),
        ...buildCardButtonParts('Approve this version …', 'Cancel')
      ])
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal',
    parts: [
      ...headParts,
      ...reasonParts,
      ...comparisonParts,
      ...proposedParts,
      ...buildButtonParts(['Approve Merge …', 'Edit first', 'Reject …'])
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal-edited',
    prepareApp: press('Edit first'),
    preparePrototype: press('Edit first'),
    parts: [
      ...comparisonParts,
      ...editedParts,
      ...buildButtonParts(['Approve this version …', 'Cancel'])
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal-rejected',
    prepareApp: press('Reject …'),
    preparePrototype: press('Reject …'),
    parts: rejectParts
  },
  {
    ...proposal,
    name: 'merge-proposal-not-approved',
    prepareApp: async (page) => {
      await page.route('**/api/proposals/*/approve', (route) => route.abort())
      await press('Approve Merge …')(page)
      await press('Approve for good')(page)
      await page.locator('.alx-failure').waitFor()
    },
    preparePrototype: async (page) => {
      await showPrototypeState(page, 'The next change is not saved')
      await press('Approve Merge …')(page)
      await press('Approve for good')(page)
      await page.locator('.trouble').waitFor()
    },
    parts: [barWithTroublePart, ...buildTroubleInBar('Try again')]
  },
  {
    ...proposal,
    name: 'merge-proposal-changed',
    prepareApp: async (page) => {
      await page.route('**/api/ideas', async (route) => {
        const response = await route.fetch()
        const ideas = (await response.json()) as {
          version: number
          questions: Record<string, unknown>[]
          contributions: Record<string, unknown>[]
        }[]
        await route.fulfill({
          response,
          json: ideas.map((idea) =>
            idea.contributions.some(({kind}) => kind === 'note')
              ? {
                  ...idea,
                  version: idea.version + 1,
                  questions: [
                    ...idea.questions,
                    {
                      id: 'question-since',
                      text: 'Would it still be useful in winter?',
                      blocking: false,
                      answer: null
                    }
                  ],
                  contributions: [
                    ...idea.contributions,
                    {
                      ...idea.contributions[0],
                      kind: 'question-added',
                      body: 'Would it still be useful in winter?',
                      agentName: 'Research Agent'
                    }
                  ]
                }
              : idea
          )
        })
      })
      await press('Approve Merge …')(page)
      await page.locator('.alx-failure').waitFor()
    },
    preparePrototype: async (page) => {
      await showPrototypeState(
        page,
        'An agent changed the Idea before your next change'
      )
      await press('Approve Merge …')(page)
      await page.locator('.trouble').waitFor()
    },
    parts: [
      barWithTroublePart,
      ...buildTroubleInBar('Try again')
        .filter(({name}) => name !== 'Try again')
        .map((part) => ({...part, leaveOut: ['height'] as const}))
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal-overtaken',
    prepareApp: async (page) => {
      await press('Edit first')(page)
      await page.getByLabel('Title', {exact: true}).fill('One board for all')
      await page.route('**/api/proposals*', async (route) => {
        const response = await route.fetch()
        const proposals = (await response.json()) as object[]
        const isForOpenOnes = route.request().url().includes('state=open')
        await route.fulfill({
          response,
          json: isForOpenOnes
            ? []
            : proposals.map((listed) => ({...listed, state: 'stale'}))
        })
      })
      await press('Approve this version …')(page)
      await page
        .getByRole('button', {
          name: 'Use it in a Merge of your own',
          exact: true
        })
        .waitFor()
    },
    preparePrototype: async (page) => {
      await press('Edit first')(page)
      await page.getByLabel('Title', {exact: true}).fill('One board for all')
      await showPrototypeState(
        page,
        'The Proposal was overtaken before you decide'
      )
      await press('Approve this version …')(page)
      await press('Approve for good')(page)
      await page
        .getByRole('button', {
          name: 'Use it in a Merge of your own',
          exact: true
        })
        .waitFor()
    },
    parts: [
      ...noticeParts,
      {
        name: 'What was written',
        below: 'window',
        app: '.alx-notice blockquote',
        prototype: '.none blockquote',
        leaveOut: ['height', 'space above']
      },
      {
        name: 'Use it in a Merge of your own',
        below: 'What was written',
        ...findButton('Use it in a Merge of your own')
      },
      {
        name: 'Open Proposals',
        alongside: 'Use it in a Merge of your own',
        after: 'Use it in a Merge of your own',
        ...findOnBothSides((page) =>
          page.getByRole('link', {name: 'Open Proposals', exact: true})
        )
      }
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal-not-loaded',
    prepareApp: async (page) => {
      await page.route('**/api/proposals*', (route) => route.abort())
      await page.reload()
      await page.locator('.alx-notice').waitFor()
    },
    preparePrototype: (page) =>
      showPrototypeState(page, 'Only the Proposals can’t be loaded'),
    parts: [
      ...noticeParts,
      {
        name: 'Try again',
        below: 'Text of the notice',
        ...findButton('Try again')
      }
    ]
  },
  {
    ...proposal,
    name: 'merge-proposal-on-idea',
    appAddress: ({proposedIdea}) => proposedIdea,
    prototypeAddress: '#/idea/tooltree',
    parts: [
      {
        name: 'Core Statement',
        below: 'window',
        app: '.core-statement',
        prototype: '.core',
        leaveOut: ['height', 'space above']
      },
      {
        name: 'Proposal',
        below: 'Core Statement',
        app: 'alx-idea-merge-proposal article',
        prototype: '.idea .proposal',
        leaveOut: ['height']
      },
      {
        name: 'Heading of the Proposal',
        alongside: 'Proposal',
        app: 'alx-idea-merge-proposal h2',
        prototype: '.idea .proposal h2',
        leaveOut: ['width']
      },
      {
        name: 'What it proposes',
        below: 'Heading of the Proposal',
        app: 'alx-idea-merge-proposal p',
        prototype: '.idea .proposal p',
        leaveOut: ['width', 'height']
      },
      {
        name: 'Compare and decide',
        below: 'What it proposes',
        app: 'alx-idea-merge-proposal a',
        prototype: '.idea .proposal .btn'
      }
    ]
  }
]
