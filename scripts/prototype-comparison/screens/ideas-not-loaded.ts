import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {showPrototypeState} from './show-prototype-state.ts'

export const ideasNotLoadedScreen: ComparedScreen = {
  name: 'ideas-not-loaded',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route('**/api/ideas', (route) => route.abort())
    await page.reload()
    await page.getByRole('alert').waitFor()
  },
  prototypeAddress: '#/',
  preparePrototype: (page) =>
    showPrototypeState(page, 'The Ideas can\u2019t be loaded'),
  parts: [
    {
      name: 'Card',
      app: '.alx-notice',
      prototype: '.lead',
      below: 'window'
    },
    {
      name: 'Title',
      ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
      alongside: 'Card'
    },
    {
      name: 'Text',
      app: '.alx-notice p',
      prototype: '.lead p',
      below: 'Title'
    },
    {
      name: 'Try again',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Try again', exact: true})
      ),
      below: 'Text'
    }
  ]
}
