import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const getMainNavigation = (page: Page) =>
  page.getByRole('navigation', {name: 'Main', exact: true})

const buildLink = (
  name: 'Ideas' | 'Problems' | 'Proposals' | 'Village'
): ComparedPart => ({
  name: `Link to ${name}`,
  ...findOnBothSides((page) =>
    getMainNavigation(page).getByText(name, {exact: true})
  ),
  below: 'window'
})

export const headerScreen: ComparedScreen = {
  name: 'header',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prototypeAddress: '#/',
  parts: [
    {
      name: 'Header',
      below: 'window',
      ...findOnBothSides((page) => page.getByRole('banner')),
      // The app's reaches over the whole window, and only its line shows that.
      leaveOut: ['width', 'distance from the left', 'space inside left']
    },
    {
      name: 'Alexandria',
      app: (page) =>
        page.getByRole('banner').getByText('Alexandria', {exact: true}),
      prototype: '.brand',
      below: 'window'
    },
    buildLink('Ideas'),
    buildLink('Problems'),
    buildLink('Proposals'),
    buildLink('Village'),
    {
      name: 'Capture',
      app: (page) =>
        page
          .getByRole('banner')
          .getByRole('button', {name: 'Capture', exact: true}),
      prototype: '.top .cap',
      below: 'window'
    },
    {
      name: 'Icon of Capture',
      alongside: 'Capture',
      app: (page) =>
        page
          .getByRole('banner')
          .getByRole('button', {name: 'Capture', exact: true})
          .locator('svg'),
      prototype: '.top .cap svg'
    },
    {
      name: 'Switch to the other mode',
      ...findOnBothSides((page) =>
        page.getByRole('banner').getByRole('button', {name: 'Switch to'})
      ),
      below: 'window'
    },
    {
      name: 'Icon of the switch',
      alongside: 'Switch to the other mode',
      ...findOnBothSides((page) =>
        page
          .getByRole('banner')
          .getByRole('button', {name: 'Switch to'})
          .locator('svg')
      )
    },
    {
      name: 'Account',
      ...findOnBothSides((page) =>
        page.getByRole('banner').getByRole('button', {name: 'account'})
      ),
      below: 'window'
    },
    {
      name: 'Icon of the Account',
      alongside: 'Account',
      ...findOnBothSides((page) =>
        page
          .getByRole('banner')
          .getByRole('button', {name: 'account'})
          .locator('svg')
      )
    }
  ]
}
