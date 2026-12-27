import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaParts} from './build-idea-parts.ts'

/** A Ready Idea, with the Hand-off Brief open. */
export const readyIdeaScreen: ComparedScreen = {
  name: 'ready-idea',
  design: 'graduate-an-idea',
  appAddress: ({readyIdea}) => readyIdea,
  prototypeAddress: '#/idea/lantern',
  parts: [
    ...changeParts(buildIdeaParts('What stays behind'), {
      // The address of the next Building makes the panel taller, which moves
      // what stands at its bottom.
      'Panel with the Buildings': {leaveOut: ['corners', 'height']},
      'Current stage': {
        leaveOut: [
          'width',
          'space inside left',
          'distance from the top of the part beside it'
        ]
      },
      'Arrow to the next stage': {
        leaveOut: ['distance from the top of the part beside it']
      },
      // Its width follows the count, which differs here.
      History: {leaveOut: ['width', 'distance from the left']},
      'Icon of History': {leaveOut: ['distance from the left']},
      // On the phone the taller card stands above it.
      'First row': {
        leaveOut: ['height', 'space inside left', 'space inside top']
      }
    }),
    {
      name: 'Address of the next Building',
      alongside: 'Panel with the Buildings',
      ...findOnBothSides('.growth .alx-address-plate, .growth .plate')
    },
    {
      name: 'Label of the link',
      below: 'Panel with the Buildings',
      app: 'alx-graduation-form label',
      prototype: '.lfi label'
    },
    {
      name: 'Field for the link',
      below: 'Label of the link',
      app: 'alx-graduation-form input',
      prototype: '.lfi input'
    },
    {
      name: 'Hint of the link',
      below: 'Field for the link',
      app: 'alx-graduation-form .note',
      prototype: '.lfi .hint'
    },
    {
      name: 'Graduate …',
      below: 'Field for the link',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Graduate …', exact: true})
      )
    },
    {
      name: 'What stays behind',
      below: 'Graduate …',
      app: '.staying',
      prototype: '.stays',
      // The Ideas differ in their Notes and Links.
      leaveOut: ['width']
    },
    {
      name: 'Heading in the Hand-off Brief',
      alongside: 'First row',
      app: (page) =>
        page
          .getByRole('region', {name: 'Hand-off Brief', exact: true})
          .getByRole('heading', {name: 'Core Statement', exact: true}),
      prototype: '.brief .m2'
    },
    {
      name: 'Text in the Hand-off Brief',
      app: (page) =>
        page
          .getByRole('region', {name: 'Hand-off Brief', exact: true})
          .getByRole('paragraph'),
      prototype: '.brief .md p',
      below: 'Heading in the Hand-off Brief',
      leaveOut: ['height']
    },
    {
      name: 'Show all',
      alongside: 'Heading in the Hand-off Brief',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Show all, about'})
      ),
      // The number of words is part of it, and what is shortened differs.
      leaveOut: ['width', 'distance from the top of the part beside it']
    },
    {
      name: 'Copy as Markdown',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Copy as Markdown', exact: true})
      ),
      below: 'Show all'
    },
    {
      name: 'Icon of Copy as Markdown',
      alongside: 'Copy as Markdown',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'Copy as Markdown', exact: true})
          .locator('svg')
      )
    },
    {
      name: 'Show the Markdown',
      alongside: 'Copy as Markdown',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Show the Markdown', exact: true})
      )
    }
  ]
}
