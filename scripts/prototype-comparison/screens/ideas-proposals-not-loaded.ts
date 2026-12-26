import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {showPrototypeState} from './show-prototype-state.ts'

/** The list of Ideas when only the Proposals could not be loaded. */
export const ideasProposalsNotLoadedScreen: ComparedScreen = {
  name: 'ideas-proposals-not-loaded',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route('**/api/proposals?*', (route) => route.abort())
    await page.reload()
    await page.getByRole('alert').waitFor()
  },
  prototypeAddress: '#/',
  preparePrototype: (page) =>
    showPrototypeState(page, 'Only the Proposals can\u2019t be loaded'),
  parts: [
    {
      name: 'Message',
      ...findOnBothSides((page) => page.getByRole('alert')),
      below: 'window'
    },
    {
      name: 'Icon of the message',
      ...findOnBothSides((page) => page.getByRole('alert').locator('svg')),
      alongside: 'Message'
    },
    {
      name: 'Text of the message',
      ...findOnBothSides((page) => page.getByRole('alert').locator('p')),
      alongside: 'Message'
    },
    {
      name: 'Try again',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Try again', exact: true})
      ),
      alongside: 'Message'
    }
  ]
}
