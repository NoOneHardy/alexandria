import type {Page} from '@playwright/test'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {ASKING_AGENTS} from './asking-agents.ts'
import {buildOutsideParts} from './build-outside-parts.ts'
import {buildTextPart} from './build-text-part.ts'
import {serveConnectRequest} from './serve-connect-request.ts'
import {showConnectPrototype} from './show-connect-prototype.ts'

const OPEN_ALEXANDRIA = 'Open Alexandria'

const DESTINATIONS = {
  claude: 'https://claude.ai/callback',
  app: 'fernschreiber://connected',
  appWithLongName: 'fernschreiber://connected',
  unnamed: 'http://127.0.0.1:53124/callback'
} as const

const CONNECT_LABELS = {
  claude: 'Connect Claude',
  app: 'Connect Fernschreiber',
  appWithLongName: 'Connect this Agent',
  unnamed: 'Connect this Agent'
} as const

// Every text below the one before it.
const stackTexts = (
  first: string,
  texts: Readonly<Record<string, string>>
): ComparedPart[] => {
  const names = [first, ...Object.keys(texts)]
  return Object.entries(texts).map(([name, text], index) =>
    buildTextPart(name, text, {below: names[index] ?? first})
  )
}

const buildSpinnerParts = (text: string): ComparedPart[] => [
  {
    name: 'Line that says what goes on',
    app: '.waiting',
    prototype: '[role=status].acts',
    below: 'Title'
  },
  {
    name: 'Turning circle',
    app: '.spinner',
    prototype: '.spin',
    alongside: 'Line that says what goes on'
  },
  {
    ...buildTextPart('What goes on', text, {
      alongside: 'Line that says what goes on'
    }),
    // On one side it is the line itself, on the other a part of it.
    leaveOut: [
      'width',
      'distance from the left',
      'space inside left',
      'space beside the icon'
    ]
  }
]

// Two buttons beside each other, or one below the other on the phone.
const buildButtonParts = (
  labels: readonly string[],
  below: string
): ComparedPart[] =>
  labels.map((label) => ({
    name: `"${label}"`,
    ...findOnBothSides((page) => page.getByText(label, {exact: true})),
    below
  }))

const answer = async (
  page: Page,
  agent: keyof typeof DESTINATIONS,
  choice: ConsentChoice
): Promise<void> => {
  await page.route('**/api/consent', (route) =>
    route.fulfill({json: {redirectTo: '/oauth/authorize/compared'}})
  )
  await serveWayBack(page, agent, choice === 'allow' ? 'connected' : 'refused')
  await serveConnectRequest(page, {
    prompt: 'consent',
    accountName: 'Mara Lindt',
    ...ASKING_AGENTS[agent]
  })
  await page
    .getByRole('button', {
      name: choice === 'allow' ? CONNECT_LABELS[agent] : 'Don’t connect',
      exact: true
    })
    .click()
}

const serveWayBack = async (
  page: Page,
  agent: keyof typeof DESTINATIONS,
  outcome: 'connected' | 'refused'
): Promise<void> => {
  await page.route('**/oauth/authorize/compared', (route) =>
    route.fulfill({json: {redirectTo: DESTINATIONS[agent], outcome}})
  )
  // Without a page the browser stays where it is.
  for (const address of [DESTINATIONS.claude, DESTINATIONS.unnamed]) {
    await page.route(`${address}**`, (route) => route.fulfill({status: 204}))
  }
}

const LEAVING_TEXTS = {
  claude: {
    goingBack: 'Going back to claude.ai …',
    goOn: 'Continue to claude.ai'
  },
  unnamed: {
    goingBack: 'Going back to this device …',
    goOn: 'Continue to the Agent'
  }
} as const

type End = Pick<ComparedScreen, 'name' | 'parts'> &
  Required<Pick<ComparedScreen, 'prepareApp' | 'preparePrototype'>>

const buildEndScreen = (end: End): ComparedScreen => ({
  design: 'log-in-and-connect',
  appAddress: () => '/login',
  prototypeAddress: '#/login',
  ...end
})

const buildLeavingScreen = (
  name: string,
  title: string,
  decision: ConsentChoice | 'already',
  agent: keyof typeof LEAVING_TEXTS = 'claude'
): ComparedScreen =>
  buildEndScreen({
    name,
    prepareApp: async (page) => {
      if (decision === 'already') {
        await serveWayBack(page, agent, 'connected')
        await page.route('**/connect/compared/api/login', (route) =>
          route.fulfill({json: {redirectTo: '/oauth/authorize/compared'}})
        )
        await serveConnectRequest(page, {
          prompt: 'login',
          ...ASKING_AGENTS[agent]
        })
      } else {
        await answer(page, agent, decision)
      }
      // It appears once going back takes long.
      await page
        .getByRole('button', {name: LEAVING_TEXTS[agent].goOn, exact: true})
        .waitFor()
    },
    preparePrototype: (page) =>
      showConnectPrototype(
        page,
        'leaving',
        {agent, logged: true, decision, answered: true},
        "$('#stuck').hidden = false"
      ),
    parts: [
      ...buildOutsideParts(title, 'lively'),
      ...buildSpinnerParts(LEAVING_TEXTS[agent].goingBack),
      ...buildButtonParts(
        [LEAVING_TEXTS[agent].goOn, OPEN_ALEXANDRIA],
        'Line that says what goes on'
      )
    ]
  })

const buildTabLeftOpenScreen = (
  name: string,
  decision: ConsentChoice,
  title: string,
  result: string,
  hint: string,
  agent: 'app' | 'appWithLongName' = 'app',
  reopen = 'Open Fernschreiber again'
): ComparedScreen =>
  buildEndScreen({
    name,
    prepareApp: async (page) => {
      await answer(page, agent, decision)
      await page.getByText(title, {exact: true}).waitFor()
    },
    preparePrototype: (page) =>
      showConnectPrototype(page, 'done', {
        // The prototype has no app with a long name, but its text is the same
        // for any Agent with one.
        agent: agent === 'app' ? 'app' : 'long',
        logged: true,
        decision,
        answered: true
      }),
    parts: [
      ...buildOutsideParts(title, 'lively'),
      ...stackTexts('Title', {Result: result, Hint: hint}),
      ...buildButtonParts([reopen, OPEN_ALEXANDRIA], 'Hint')
    ]
  })

const buildClosedScreen = (
  name: string,
  title: string,
  text: string,
  prepareApp: End['prepareApp'],
  prototypeState: Readonly<Record<string, string | boolean>>
): ComparedScreen =>
  buildEndScreen({
    name,
    prepareApp: async (page, size) => {
      await prepareApp(page, size)
      await page.getByText(title, {exact: true}).waitFor()
    },
    preparePrototype: (page) =>
      showConnectPrototype(page, 'expired', {logged: true, ...prototypeState}),
    parts: [
      ...buildOutsideParts(title, 'dead end'),
      ...stackTexts('Title', {Text: text}),
      ...buildButtonParts([OPEN_ALEXANDRIA], 'Text')
    ]
  })

const NO_LONGER_OPEN = 'This Connect Request is no longer open'
const ANSWERED = 'You already answered this request'

/** A Connect Request before its question and after it. */
export const connectEndScreens: readonly ComparedScreen[] = [
  buildEndScreen({
    name: 'connect-opening',
    prepareApp: async (page) => {
      await serveConnectRequest(page, 'slow')
      await page.getByText('This takes longer than usual').waitFor()
    },
    preparePrototype: (page) =>
      showConnectPrototype(
        page,
        'waiting',
        {agent: 'claude'},
        "$('#wait').textContent = 'This takes longer than usual …'"
      ),
    parts: [
      ...buildOutsideParts('Opening the Connect Request', 'lively'),
      ...buildSpinnerParts('This takes longer than usual …')
    ]
  }),
  buildEndScreen({
    name: 'connect-not-reached',
    prepareApp: async (page) => {
      await serveConnectRequest(page, 'unreachable')
      await page.getByText('Try again', {exact: true}).waitFor()
    },
    preparePrototype: (page) => showConnectPrototype(page, 'unreachable'),
    parts: [
      ...buildOutsideParts('Alexandria doesn’t answer', 'dead end'),
      ...stackTexts('Title', {
        Text: 'The Connect Request couldn’t be opened. Nothing has been connected.'
      }),
      ...buildButtonParts(['Try again'], 'Text')
    ]
  }),
  buildLeavingScreen('connect-allowed', 'You allowed “Claude”', 'allow'),
  buildLeavingScreen('connect-refused', '“Claude” was not connected', 'deny'),
  buildLeavingScreen(
    'connect-already',
    '“Claude” is already connected',
    'already'
  ),
  buildLeavingScreen(
    'connect-allowed-unnamed',
    'You allowed Unnamed Agent',
    'allow',
    'unnamed'
  ),
  buildTabLeftOpenScreen(
    'connect-tab-left-open-long-name',
    'allow',
    `You allowed “${ASKING_AGENTS.long.agentName}”`,
    'The app should be open again and finish connecting there. You can close this tab.',
    'Did it not open? Open it again, or start again from the Agent.',
    'appWithLongName',
    'Open the app again'
  ),
  buildTabLeftOpenScreen(
    'connect-tab-left-open',
    'allow',
    'You allowed “Fernschreiber”',
    'The app should be open again and finish connecting there. You can close this tab.',
    'Did it not open? Open it again, or start again from the Agent.'
  ),
  buildTabLeftOpenScreen(
    'connect-tab-left-open-refused',
    'deny',
    '“Fernschreiber” was not connected',
    'It got no access to Alexandria. You can close this tab.',
    'The Agent waits for this answer. If it didn’t open, open it again.'
  ),
  buildClosedScreen(
    'connect-ran-out',
    NO_LONGER_OPEN,
    '“Claude” waited longer than 10 minutes for your answer. Nothing has been connected. Start again from the Agent.',
    async (page) => {
      await serveConnectRequest(page, {
        prompt: 'consent',
        accountName: 'Mara Lindt',
        ...ASKING_AGENTS.claude
      })
      const connect = page.getByRole('button', {
        name: 'Connect Claude',
        exact: true
      })
      await connect.waitFor()
      await page.route('**/connect/compared/api/**', (route) =>
        route.fulfill({status: 400, json: {}})
      )
      await connect.click()
    },
    {agent: 'claude', lapsed: true}
  ),
  buildClosedScreen(
    'connect-no-longer-open',
    NO_LONGER_OPEN,
    'It lasts 10 minutes and only works in the browser where it was started. Nothing has been connected. Start again from the Agent, in this browser.',
    (page) => serveConnectRequest(page, 'gone'),
    {}
  ),
  buildClosedScreen(
    'connect-answered',
    ANSWERED,
    '“Claude” was let in.',
    (page) =>
      serveConnectRequest(page, {
        prompt: 'none',
        answer: 'allow',
        agentName: 'Claude'
      }),
    {agent: 'claude', answered: true, decision: 'allow'}
  ),
  buildClosedScreen(
    'connect-answered-refused',
    ANSWERED,
    'You didn’t connect “Claude”. To connect it after all, start again from the Agent.',
    (page) =>
      serveConnectRequest(page, {
        prompt: 'none',
        answer: 'deny',
        agentName: 'Claude'
      }),
    {agent: 'claude', answered: true, decision: 'deny'}
  ),
  buildClosedScreen(
    'connect-answered-unnamed',
    ANSWERED,
    'Unnamed Agent was let in.',
    (page) =>
      serveConnectRequest(page, {
        prompt: 'none',
        answer: 'allow',
        agentName: null
      }),
    {agent: 'unnamed', answered: true, decision: 'allow'}
  )
]
