import type {Page} from '@playwright/test'
import {getAccountButton} from '../../../e2e/get-account-button.ts'
import type {ScreenName} from '../../../e2e/screen-name.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {getCaptureArrow} from '../../../e2e/get-capture-arrow.ts'

const getMainNavigation = (page: Page) =>
  page.getByRole('navigation', {name: 'Main', exact: true})

const buildLink = (name: ScreenName): ComparedPart => ({
  name: `Link to ${name}`,
  ...findOnBothSides((page) =>
    getMainNavigation(page).getByText(name, {exact: true})
  ),
  below: 'window',
  // The Account menu holds them on the phone.
  onlyOn: 'desktop'
})

export const headerScreen: ComparedScreen = {
  name: 'header',
  design: 'problems',
  appAddress: () => '/ideas',
  prototypeAddress: '#/',
  parts: [
    {
      name: 'Header',
      below: 'window',
      ...findOnBothSides((page) => page.getByRole('banner'))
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
      name: 'Arrow beside Capture',
      ...findOnBothSides(getCaptureArrow),
      after: 'Capture',
      below: 'window'
    },
    {
      name: 'Icon of the arrow',
      alongside: 'Arrow beside Capture',
      ...findOnBothSides((page) => getCaptureArrow(page).locator('svg'))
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
      ...findOnBothSides(getAccountButton),
      below: 'window'
    },
    {
      name: 'Icon of the Account',
      alongside: 'Account',
      ...findOnBothSides((page) => getAccountButton(page).locator('svg'))
    }
  ]
}
