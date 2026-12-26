import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The Idea was deleted. */
export const ideaGoneScreen: ComparedScreen = {
  name: 'idea-gone',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas/gone',
  prototypeAddress: '#/idea/gone',
  parts: [
    {
      name: 'Card',
      below: 'window',
      app: 'main section',
      prototype: 'main section'
    },
    {name: 'Heading', alongside: 'Card', ...findOnBothSides('main h1')},
    {name: 'Text', below: 'Heading', ...findOnBothSides('main section p')},
    {
      name: 'Back to the Ideas',
      below: 'Text',
      ...findOnBothSides((page) =>
        page.getByRole('link', {name: 'Back to the Ideas', exact: true})
      )
    }
  ]
}
