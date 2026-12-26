import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {newProblemParts} from './new-problem-parts.ts'
import {startNewProblem} from './start-new-problem.ts'

/** A new Problem is written in the capture form, and others are similar. */
export const captureNewProblemScreen: ComparedScreen = {
  name: 'capture-new-problem',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await startNewProblem(page, 'Bored on the train, refuted')
  },
  prototypeAddress: '#/capture',
  preparePrototype: (page) => startNewProblem(page, 'Forgotten medicine again'),
  parts: [
    ...newProblemParts,
    {
      name: 'Similar',
      app: '.similar-heading',
      prototype: '.nearh',
      below: 'Statement'
    },
    {
      name: 'And more',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'and 1 more', exact: true})
      ),
      alongside: 'Similar'
    },
    {
      name: 'Similar Problem',
      app: '.similar li',
      prototype: '.near li',
      below: 'Similar',
      // Its statement may take two lines.
      leaveOut: ['height']
    },
    {
      name: 'Title of the similar Problem',
      app: '.similar .title',
      prototype: '.near li b',
      below: 'Similar',
      leaveOut: ['width']
    },
    {
      name: 'Statement of the similar Problem',
      app: '.similar .statement',
      prototype: '.near li small',
      below: 'Title of the similar Problem',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Link it instead',
      app: '.similar li .alx-link',
      prototype: '.near li .lnk',
      alongside: 'Similar Problem',
      leaveOut: ['distance from the top of the part beside it']
    }
  ]
}
