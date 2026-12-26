import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {ASKING_AGENTS} from './asking-agents.ts'
import {buildReasonParts} from './build-reason-parts.ts'
import {buildTextPart} from './build-text-part.ts'
import {serveConnectRequest} from './serve-connect-request.ts'
import {showConnectPrototype} from './show-connect-prototype.ts'

const PERMISSIONS = [
  ['Capture Ideas and add Problems', 'A new Idea starts as a Spark.'],
  [
    'Change Ideas and Problems',
    'Rename them, add to Ideas, shelve Ideas or move them on, such as from Explored to Shaped.'
  ],
  ['Graduate Ideas', 'This is final. A Graduated Idea can’t go back to Ready.'],
  [
    'Approve Proposals, such as a Merge',
    'It can suggest one. Nothing changes until you approve it.'
  ],
  ['Delete anything', 'No Agent can delete an Idea or a Problem.']
] as const

const permissionParts = PERMISSIONS.flatMap(
  ([permission, explanation], index): ComparedPart[] => {
    const row = `Row "${permission}"`
    const panel = `Drawing of "${permission}"`
    return [
      {
        name: row,
        app: (page) => page.locator('.permissions li').nth(index),
        prototype: (page) => page.locator('.chg li').nth(index),
        alongside: 'What it can do',
        leaveOut: ['space inside left', 'space inside top']
      },
      {
        name: panel,
        app: (page) => page.locator('.before-after').nth(index),
        prototype: (page) => page.locator('.ba').nth(index),
        alongside: row,
        // A Brick's drawing is larger in the app than what is seen of it.
        leaveOut: ['space inside left', 'space inside top']
      },
      {
        name: `First Building of "${permission}"`,
        app: (page) =>
          page.locator('.before-after').nth(index).locator('.wall').first(),
        prototype: (page) =>
          page.locator('.ba').nth(index).locator('.b').first(),
        alongside: panel
      },
      {
        name: `Last Building of "${permission}"`,
        app: (page) =>
          page.locator('.before-after').nth(index).locator('.wall').last(),
        prototype: (page) =>
          page.locator('.ba').nth(index).locator('.b').last(),
        alongside: panel
      },
      {
        ...buildTextPart(`"${permission}"`, permission, {alongside: row}),
        // One side has a line of its own for it, the other only its letters.
        leaveOut: [
          'width',
          'height',
          'space inside top',
          'distance from the top of the part beside it'
        ]
      },
      buildTextPart(`Explanation of "${permission}"`, explanation, {
        alongside: row
      })
    ]
  }
)

interface ConsentState {
  name: string
  agent: keyof typeof ASKING_AGENTS
  title: string
  nameNote?: string
  /** What stands below the address. */
  addressNote: string
  /** What the warning beside the buttons says. */
  doubt?: string
  connect: string
  refuse?: string
  answerFailed?: boolean
  answer?: (page: Page) => Promise<void>
  prototypeState?: Readonly<Record<string, string | boolean>>
}

const NOT_SENT =
  'Your answer couldn’t be sent. Check your connection and answer again.'

const buildConsentParts = ({
  title,
  nameNote = 'The Agent chose this name itself. Alexandria can’t check it.',
  addressNote,
  doubt,
  connect,
  refuse = 'Don’t connect',
  answerFailed = false
}: ConsentState): ComparedPart[] => {
  const doubtPart = 'Doubt about the name'
  const firstNote = answerFailed
    ? []
    : [
        {
          ...buildTextPart(
            'Summary',
            'It can read everything and change Ideas and Problems. Graduating one is final.',
            {alongside: 'Answer'}
          ),
          onlyOn: 'phone' as const
        },
        buildTextPart(
          'Access stays',
          'Access stays, and you won’t be asked again.',
          {alongside: 'Answer'}
        )
      ]
  return [
    {
      name: 'Alexandria',
      app: '.alx-app-name',
      prototype: '.brand',
      below: 'window'
    },
    buildTextPart('Title', title, {below: 'Alexandria'}),
    buildTextPart('Note on the name', nameNote, {below: 'Title'}),
    buildTextPart('Comes from', 'Comes from', {below: 'Note on the name'}),
    {
      name: 'Address',
      app: '#return-address strong',
      prototype: '#from b',
      below: 'Comes from',
      // On one side it holds only the main domain, on the other all of it.
      leaveOut: [
        'width',
        'distance from the left',
        'space inside left',
        'height',
        'space inside top',
        'space above'
      ]
    },
    buildTextPart('Note on the address', addressNote, {below: 'Comes from'}),
    buildTextPart('Acts as', 'Acts as', {below: 'Note on the address'}),
    {
      name: 'Account',
      ...findOnBothSides((page) => page.getByText('Mara Lindt', {exact: true})),
      below: 'Acts as'
    },
    buildTextPart(
      'Note on the Account',
      'What it does is recorded under your name and its own.',
      {below: 'Account'}
    ),
    {
      name: 'What it can do',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'What it can do', exact: true})
      ),
      below: 'Alexandria'
    },
    buildTextPart(
      'What it can read',
      'It can read all Ideas, Problems and Proposals.',
      {below: 'What it can do'}
    ),
    buildTextPart('What stays with you', 'What stays with you', {
      below: 'Row "Graduate Ideas"'
    }),
    ...permissionParts,
    {
      name: 'Arrow between two Buildings',
      app: '.before-after .becomes',
      prototype: '.ba .icon',
      alongside: 'Drawing of "Capture Ideas and add Problems"'
    },
    {name: 'Answer', app: '.answer', prototype: '.foot', below: 'window'},
    ...(answerFailed
      ? buildReasonParts('Why it failed', NOT_SENT, 'Answer').map((part) =>
          part.name === 'Why it failed'
            ? {...part, below: undefined, alongside: 'Answer'}
            : part
        )
      : []),
    ...(doubt === undefined
      ? []
      : [
          {
            name: doubtPart,
            app: '#name-doubt',
            prototype: '#warn',
            alongside: 'Answer'
          },
          {
            name: 'Icon of the doubt',
            app: '#name-doubt svg',
            prototype: '#warn svg',
            alongside: doubtPart
          },
          buildTextPart('Text of the doubt', doubt, {alongside: doubtPart})
        ]),
    ...firstNote,
    {
      name: 'Connect',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: connect, exact: true})
      ),
      alongside: 'Answer'
    },
    {
      name: 'Refuse',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: refuse, exact: true})
      ),
      alongside: 'Answer'
    }
  ]
}

const buildConsentScreen = (state: ConsentState): ComparedScreen => ({
  name: state.name,
  design: 'log-in-and-connect',
  appAddress: () => '/login',
  prepareApp: async (page) => {
    await serveConnectRequest(page, {
      prompt: 'consent',
      accountName: 'Mara Lindt',
      ...ASKING_AGENTS[state.agent]
    })
    await page.getByText(state.title, {exact: true}).waitFor()
    await state.answer?.(page)
  },
  prototypeAddress: '#/login',
  preparePrototype: (page) =>
    showConnectPrototype(page, 'consent', {
      agent: state.agent,
      logged: true,
      ...state.prototypeState
    }),
  parts: buildConsentParts(state)
})

const CLAUDE = {
  agent: 'claude',
  title: 'Connect Claude?',
  addressNote:
    'Check that you know this address. You go back there after you decide.',
  connect: 'Connect Claude'
} as const

const connectClaude = (page: Page): Promise<void> =>
  page.getByRole('button', {name: 'Connect Claude', exact: true}).click()

/** The question whether an Agent may connect. */
export const consentScreens: readonly ComparedScreen[] = [
  buildConsentScreen({name: 'consent', ...CLAUDE}),
  buildConsentScreen({
    name: 'consent-doubted',
    agent: 'strange',
    title: 'Connect Claude?',
    addressNote: 'You go back there after you decide.',
    doubt:
      'This address belongs to login-helper.example, and that doesn’t fit the name “Claude”. Connect it only if you know it.',
    connect: 'Connect Claude'
  }),
  buildConsentScreen({
    name: 'consent-app',
    agent: 'app',
    title: 'Connect Fernschreiber?',
    addressNote:
      'An app here opens again after you decide, at fernschreiber://connected.',
    connect: 'Connect Fernschreiber'
  }),
  buildConsentScreen({
    name: 'consent-unnamed',
    agent: 'unnamed',
    title: 'Connect an Agent without a name?',
    nameNote: 'Alexandria can’t tell which Agent this is.',
    addressNote:
      'You go back to a page on this device after you decide, at 127.0.0.1:53124.',
    doubt:
      'This Agent gave no name. Connect it only if you started this yourself just now.',
    connect: 'Connect this Agent'
  }),
  buildConsentScreen({
    name: 'consent-long-name',
    agent: 'long',
    title: `Connect ${ASKING_AGENTS.long.agentName}?`,
    addressNote:
      'Check that you know this address. You go back there after you decide.',
    connect: 'Connect this Agent'
  }),
  buildConsentScreen({
    name: 'consent-sending',
    ...CLAUDE,
    connect: 'Connecting …',
    answer: async (page) => {
      await page.route('**/api/consent', () => undefined)
      await connectClaude(page)
    },
    prototypeState: {sending: 'allow'}
  }),
  buildConsentScreen({
    name: 'consent-refusing',
    ...CLAUDE,
    refuse: 'Sending …',
    answer: async (page) => {
      await page.route('**/api/consent', () => undefined)
      await page
        .getByRole('button', {name: 'Don’t connect', exact: true})
        .click()
    },
    prototypeState: {sending: 'deny'}
  }),
  buildConsentScreen({
    name: 'consent-not-sent',
    ...CLAUDE,
    answerFailed: true,
    answer: async (page) => {
      await page.route('**/api/consent', (route) => route.abort())
      await connectClaude(page)
      await page.getByRole('alert').waitFor()
    },
    prototypeState: {err: true}
  })
]
