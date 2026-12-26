import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {showPrototypeState} from './show-prototype-state.ts'

/** The backend can't be reached. */
export const ideaNotLoadedScreen: ComparedScreen = {
  name: 'idea-not-loaded',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await page.route('**/api/ideas/*', (route) => route.abort())
    await page.reload()
    await page.getByRole('button', {name: 'Try again', exact: true}).waitFor()
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: (page) =>
    showPrototypeState(page, 'The Ideas can’t be loaded'),
  parts: [
    {name: 'Card', below: 'window', ...findOnBothSides('main section')},
    {
      name: 'Heading',
      alongside: 'Card',
      ...findOnBothSides('main h1')
    },
    {name: 'Text', below: 'Heading', ...findOnBothSides('main section p')},
    {
      name: 'Try again',
      below: 'Text',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Try again', exact: true})
      )
    }
  ]
}
