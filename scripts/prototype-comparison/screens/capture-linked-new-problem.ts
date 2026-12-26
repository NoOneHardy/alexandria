import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {linkNewProblem} from './link-new-problem.ts'

const findButton = (name: string) =>
  findOnBothSides((page) => page.getByRole('button', {name, exact: true}))

/** A new Problem is linked, and will be saved together with the Idea. */
export const captureLinkedNewProblemScreen: ComparedScreen = {
  name: 'capture-linked-new-problem',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await linkNewProblem(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: linkNewProblem,
  parts: [
    {
      name: 'New Problem',
      app: 'alx-capture-problems li',
      prototype: '.part:nth-of-type(4) .got',
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'Its Title',
      app: 'alx-capture-problems li .title',
      prototype: '.part:nth-of-type(4) .got b',
      alongside: 'New Problem'
    },
    {
      name: 'That it is new',
      app: 'alx-capture-problems li .alx-option-hint',
      prototype: '.part:nth-of-type(4) .got small',
      below: 'Its Title'
    },
    {
      name: 'Change it',
      ...findButton('Change zzz'),
      alongside: 'New Problem'
    },
    {
      name: 'Icon of Change it',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'Change zzz', exact: true})
          .locator('svg')
      ),
      alongside: 'Change it'
    },
    {
      name: 'Unlink it',
      ...findButton('Unlink zzz'),
      alongside: 'New Problem',
      after: 'Change it'
    },
    {
      name: 'Icon of Unlink it',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'Unlink zzz', exact: true})
          .locator('svg')
      ),
      alongside: 'Unlink it'
    },
    {
      name: 'Link another Problem',
      ...findButton('Link another Problem'),
      below: 'New Problem'
    }
  ]
}
