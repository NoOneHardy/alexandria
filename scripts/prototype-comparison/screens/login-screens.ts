import type {LoginReason} from '@alexandria/common/login-reason-schema'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {ASKING_AGENTS} from './asking-agents.ts'
import {buildOutsideParts} from './build-outside-parts.ts'
import {buildReasonParts} from './build-reason-parts.ts'
import {buildTextPart} from './build-text-part.ts'
import {serveConnectRequest} from './serve-connect-request.ts'
import {showConnectPrototype} from './show-connect-prototype.ts'

const LOG_IN = 'Log in with GitHub'
const TRY_AGAIN = 'Try again with GitHub'

const buildLoginParts = (
  button: string,
  lines: readonly {name: string; text: string}[]
): ComparedPart[] => [
  ...buildOutsideParts('Log in to Alexandria', 'lively'),
  ...lines.flatMap(({name, text}, index) =>
    buildReasonParts(name, text, lines[index - 1]?.name ?? 'Title')
  ),
  buildTextPart(
    'Who gets in',
    'Only accounts that the owner of this Alexandria has let in can log in.',
    {below: lines.at(-1)?.name ?? 'Title'}
  ),
  buildTextPart('Log in', button, {below: 'Who gets in'}),
  {
    name: 'Icon of Log in',
    app: 'main .alx-button svg',
    prototype: 'main .btn svg',
    alongside: 'Log in'
  }
]

const buildReasonScreen = (
  name: string,
  reason: LoginReason,
  prototypeReason: string,
  text: string,
  button = LOG_IN
): ComparedScreen => ({
  name,
  design: 'log-in-and-connect',
  appAddress: () => `/login?reason=${reason}`,
  prototypeAddress: '#/login',
  preparePrototype: (page) =>
    showConnectPrototype(page, 'login', {why: prototypeReason}),
  parts: buildLoginParts(button, [{name: 'Reason', text}])
})

const buildWaitingAgentScreen = (
  name: string,
  agent: keyof typeof ASKING_AGENTS,
  text: string,
  cancelled = false
): ComparedScreen => ({
  name,
  design: 'log-in-and-connect',
  appAddress: () => '/login',
  prepareApp: async (page) => {
    await serveConnectRequest(
      page,
      {prompt: 'login', ...ASKING_AGENTS[agent]},
      `/login?returnTo=%2Fconnect%2Fcompared${cancelled ? '&reason=cancelled' : ''}`
    )
    await page.getByText('Log in first, then you decide.').waitFor()
  },
  prototypeAddress: '#/login',
  preparePrototype: (page) =>
    showConnectPrototype(page, 'login', {
      agent,
      ...(cancelled ? {why: 'cancelled'} : {})
    }),
  parts: buildLoginParts(LOG_IN, [
    {name: 'Waiting Agent', text},
    ...(cancelled
      ? [
          {
            name: 'Reason',
            text: 'You cancelled at GitHub. Nothing has changed.'
          }
        ]
      : [])
  ])
})

/** Logging in, for each reason to be there. */
export const loginScreens: readonly ComparedScreen[] = [
  {
    name: 'login',
    design: 'log-in-and-connect',
    appAddress: () => '/login',
    prototypeAddress: '#/login',
    parts: buildLoginParts(LOG_IN, [])
  },
  buildReasonScreen(
    'login-expired',
    'expired',
    'expired',
    'You were logged out. Log in again to go back to where you were.'
  ),
  buildReasonScreen(
    'login-logged-out',
    'logged-out',
    'out',
    'You’re logged out.'
  ),
  buildReasonScreen(
    'login-cancelled',
    'cancelled',
    'cancelled',
    'You cancelled at GitHub. Nothing has changed.'
  ),
  buildReasonScreen(
    'login-too-late',
    'too-late',
    'late',
    'That login took longer than 10 minutes, so it no longer counts. Log in again.',
    TRY_AGAIN
  ),
  buildReasonScreen(
    'login-other-browser',
    'other-browser',
    'browser',
    'That login was started in another browser. Log in again here.',
    TRY_AGAIN
  ),
  buildReasonScreen(
    'login-github-unreachable',
    'github-unreachable',
    'github',
    'GitHub can’t be reached right now. Try again in a moment.',
    TRY_AGAIN
  ),
  buildWaitingAgentScreen(
    'login-agent-waits',
    'claude',
    'An Agent that calls itself “Claude” wants to connect, from claude.ai. Log in first, then you decide.'
  ),
  buildWaitingAgentScreen(
    'login-doubted-agent-waits',
    'strange',
    'An Agent that calls itself “Claude” wants to connect, from login-helper.example. That doesn’t fit the name. Log in first, then you decide.'
  ),
  buildWaitingAgentScreen(
    'login-unnamed-agent-waits',
    'unnamed',
    'An Agent without a name wants to connect, from this device. Log in first, then you decide.'
  ),
  buildWaitingAgentScreen(
    'login-agent-waits-cancelled',
    'claude',
    'An Agent that calls itself “Claude” wants to connect, from claude.ai. Log in first, then you decide.',
    true
  ),
  {
    name: 'login-both-ran-out',
    design: 'log-in-and-connect',
    appAddress: () => '/login',
    prepareApp: async (page) => {
      // The tab only knows the Agent when it showed it waiting before.
      await serveConnectRequest(
        page,
        {prompt: 'login', ...ASKING_AGENTS.claude},
        '/login?returnTo=%2Fconnect%2Fcompared'
      )
      await page.getByText('Log in first, then you decide.').waitFor()
      await serveConnectRequest(
        page,
        'gone',
        '/login?reason=too-late&returnTo=%2Fconnect%2Fcompared'
      )
      await page.getByText('has run out too').waitFor()
    },
    prototypeAddress: '#/login',
    preparePrototype: (page) =>
      showConnectPrototype(page, 'login', {lost: '“Claude”'}),
    parts: buildLoginParts(TRY_AGAIN, [
      {
        name: 'Reason',
        text: 'That login took longer than 10 minutes, and the request from “Claude” has run out too. Log in, then start again from the Agent.'
      }
    ])
  }
]
