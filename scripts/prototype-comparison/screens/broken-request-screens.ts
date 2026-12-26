import type {BrokenConnectRequest} from '@alexandria/common/broken-connect-request-schema'
import {BROKEN_CONNECT_REQUEST_PATH} from '@alexandria/common/broken-connect-request-path'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildOutsideParts} from './build-outside-parts.ts'
import {buildTextPart} from './build-text-part.ts'
import {showConnectPrototype} from './show-connect-prototype.ts'

const TIME = '2026-12-25T14:32:08.000Z'
const ADDRESS = 'http://localhost:6274/oauth/callback'

const buildBrokenScreen = (
  name: string,
  prototypeState: 'client' | 'redirect',
  served: BrokenConnectRequest,
  explanation: string,
  addressParts: readonly ComparedPart[],
  advice: string
): ComparedScreen => ({
  name,
  design: 'log-in-and-connect',
  appAddress: () => '/login',
  prepareApp: async (page) => {
    await page.route(`**${BROKEN_CONNECT_REQUEST_PATH}`, (route) =>
      route.fulfill({json: served})
    )
    await page.goto('/broken-request')
    await page.getByText('Technical details', {exact: true}).click()
  },
  prototypeAddress: '#/login',
  preparePrototype: async (page) => {
    await showConnectPrototype(page, 'broken', {broken: prototypeState})
    await page.getByText('Technical details', {exact: true}).click()
  },
  parts: [
    ...buildOutsideParts('The Agent’s request doesn’t work', 'dead end'),
    buildTextPart('What happened', explanation, {below: 'Title'}),
    ...addressParts,
    buildTextPart('What to do', advice, {
      below: addressParts.at(-1)?.name ?? 'What happened'
    }),
    {
      name: 'Copy details',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Copy details', exact: true})
      ),
      below: 'What to do'
    },
    {
      name: 'Icon of Copy details',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'Copy details', exact: true})
          .locator('svg')
      ),
      alongside: 'Copy details'
    },
    buildTextPart('Open Alexandria', 'Open Alexandria', {below: 'What to do'}),
    {
      name: 'Details',
      ...findOnBothSides('details'),
      below: 'Open Alexandria'
    },
    {
      name: 'Technical details',
      ...findOnBothSides('summary'),
      alongside: 'Details'
    },
    {
      name: 'Name of a detail',
      ...findOnBothSides((page) => page.getByText('Error', {exact: true})),
      below: 'Technical details'
    },
    {
      name: 'Value of a detail',
      ...findOnBothSides((page) => page.getByText(served.error, {exact: true})),
      below: 'Technical details'
    },
    {
      name: 'Last detail',
      ...findOnBothSides((page) =>
        page.getByText('2026-12-25 14:32:08 UTC', {exact: true})
      ),
      below: 'Technical details'
    }
  ]
})

/** A Connect Request that can't go back to its Agent. */
export const brokenRequestScreens: readonly ComparedScreen[] = [
  buildBrokenScreen(
    'connect-unknown-agent',
    'client',
    {
      kind: 'unknown-agent',
      error: 'invalid_client',
      description: 'client is invalid',
      agentKnown: false,
      agentName: null,
      returnAddress: null,
      time: TIME
    },
    'Alexandria doesn’t know this Agent. It may have been registered before and been removed since. Nothing has been connected.',
    [],
    'What you can do: remove Alexandria from the Agent’s connections and add it again. If that doesn’t help, paste the details into the Agent.'
  ),
  buildBrokenScreen(
    'connect-wrong-return-address',
    'redirect',
    {
      kind: 'wrong-return-address',
      error: 'invalid_redirect_uri',
      description:
        'redirect_uri did not match any of the client’s registered redirect_uris',
      agentKnown: true,
      agentName: 'Claude',
      returnAddress: ADDRESS,
      time: TIME
    },
    '“Claude” wants to send you back to an address it didn’t register. Nothing has been connected.',
    [
      {
        name: 'Box with the address',
        app: '.alx-value-box',
        prototype: '.idbox',
        below: 'What happened'
      },
      {
        name: 'Label of the address',
        ...findOnBothSides((page) =>
          page.getByText('Address it asked for', {exact: true})
        ),
        alongside: 'Box with the address'
      },
      {
        name: 'Address',
        app: '.alx-value-box strong',
        prototype: '.idbox b',
        below: 'Label of the address'
      },
      buildTextPart(
        'Note on the name',
        'The Agent chose the name “Claude” itself. Alexandria can’t check it.',
        {below: 'Box with the address'}
      )
    ],
    'What you can do: if you started this yourself, paste the details into the Agent. If you came here through a link, close this tab.'
  )
]
