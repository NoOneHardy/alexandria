import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaParts} from './build-idea-parts.ts'

const GRADUATING_ISSUE = 513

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
        leaveOut: ['height', 'space inside left', 'space inside top'],
        leftToIssue: GRADUATING_ISSUE
      }
    }),
    {
      name: 'Address of the next Building',
      alongside: 'Panel with the Buildings',
      ...findOnBothSides('.growth .plate'),
      leftToIssue: GRADUATING_ISSUE
    },
    {
      name: 'Label of the link',
      below: 'Panel with the Buildings',
      app: '.graduate label',
      prototype: '.lfi label',
      leftToIssue: GRADUATING_ISSUE
    },
    {
      name: 'Field for the link',
      below: 'Label of the link',
      // Without the hint below it.
      app: '.graduate input',
      prototype: '.lfi input',
      leftToIssue: GRADUATING_ISSUE
    },
    {
      name: 'Hint of the link',
      below: 'Field for the link',
      app: (page) => page.getByText('For example a repository'),
      prototype: '.lfi .hint',
      leftToIssue: GRADUATING_ISSUE
    },
    {
      name: 'Graduate',
      below: 'Field for the link',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Graduate'})
      ),
      leftToIssue: GRADUATING_ISSUE
    },
    {
      name: 'What stays behind',
      below: 'Graduate',
      app: (page) => page.getByText('stay here on the'),
      prototype: '.stays',
      leftToIssue: GRADUATING_ISSUE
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
