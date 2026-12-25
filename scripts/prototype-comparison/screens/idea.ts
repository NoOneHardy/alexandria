import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaParts} from './build-idea-parts.ts'

/** An Explored Idea with all it needs to be Shaped, and every row closed. */
export const ideaScreen: ComparedScreen = {
  name: 'idea',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prototypeAddress: '#/idea/drip',
  parts: [
    ...buildIdeaParts('Move to the next stage'),
    {
      name: 'Met requirement',
      below: 'Panel with the Buildings',
      app: '.gates .met',
      prototype: '.gates .ok'
    },
    {
      name: 'Icon of a met requirement',
      alongside: 'Met requirement',
      app: '.gates .met svg',
      prototype: '.gates .ok svg'
    },
    {
      name: 'Last met requirement',
      below: 'Met requirement',
      app: '.gates li:last-child .met',
      prototype: '.gates .ok:last-child'
    },
    {
      name: 'Move to the next stage',
      below: 'Last met requirement',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Move to Shaped', exact: true})
      )
    },
    {
      name: 'Arrow of Move to the next stage',
      alongside: 'Move to the next stage',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'Move to Shaped', exact: true})
          .locator('svg')
      )
    }
  ]
}
