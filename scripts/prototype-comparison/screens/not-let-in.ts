import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildOutsideParts} from './build-outside-parts.ts'
import {buildTextPart} from './build-text-part.ts'
import {showConnectPrototype} from './show-connect-prototype.ts'

export const notLetInScreen: ComparedScreen = {
  name: 'not-let-in',
  design: 'log-in-and-connect',
  appAddress: () => '/login',
  prepareApp: async (page) => {
    await page.route('**/api/auth/refused-login', (route) =>
      route.fulfill({json: {login: 'tom-reuter', githubId: '48210377'}})
    )
    await page.goto('/not-allowed')
    await page.getByText('48210377', {exact: true}).waitFor()
  },
  prototypeAddress: '#/notallowed',
  preparePrototype: (page) => showConnectPrototype(page, 'notallowed'),
  parts: [
    ...buildOutsideParts('This account isn’t let in', 'dead end'),
    buildTextPart(
      'What happened',
      'You logged in at GitHub as tom-reuter, but the owner of this Alexandria hasn’t let that account in. If you know them, send them this ID.',
      {below: 'Title'}
    ),
    {
      name: 'Box with the ID',
      app: '.alx-value-box',
      prototype: '.idbox',
      below: 'What happened'
    },
    {
      name: 'Label of the ID',
      ...findOnBothSides((page) =>
        page.getByText('GitHub user ID', {exact: true})
      ),
      alongside: 'Box with the ID'
    },
    {
      name: 'ID',
      ...findOnBothSides((page) => page.getByText('48210377', {exact: true})),
      below: 'Label of the ID'
    },
    {
      name: 'Copy ID',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Copy ID', exact: true})
      ),
      alongside: 'Box with the ID'
    },
    {
      name: 'Icon of Copy ID',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Copy ID', exact: true}).locator('svg')
      ),
      alongside: 'Copy ID'
    },
    buildTextPart(
      'Another account',
      'To use another account, switch to it at GitHub first.',
      {below: 'Box with the ID'}
    ),
    {
      name: 'Link to GitHub',
      ...findOnBothSides((page) =>
        page.getByText('switch to it at GitHub', {exact: true})
      ),
      alongside: 'Another account'
    },
    buildTextPart('Back to login', 'Back to login', {below: 'Another account'})
  ]
}
