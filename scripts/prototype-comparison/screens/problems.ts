import type {ComparedScreen} from '../compared-screen.ts'
import {buildProblemsParts} from './build-problems-parts.ts'

/** The list of Problems. On the desktop the first one is opened beside it. */
export const problemsScreen: ComparedScreen = {
  name: 'problems',
  design: 'problems',
  appAddress: () => '/problems',
  prototypeAddress: '#/problems',
  parts: [
    {
      name: 'Arrow beside Capture',
      app: (page) =>
        page.getByRole('button', {name: 'Capture an Idea or add a Problem'}),
      prototype: '.capmore',
      below: 'window',
      leftToIssue: 508
    },
    ...buildProblemsParts('first'),
    {
      name: 'Opened Problem in the list',
      app: '.rows > li:first-child',
      prototype: '.plist > li:first-child a',
      below: 'Chosen group',
      // How many Buildings stand at its end depends on the Problem.
      leaveOut: ['space beside the icon']
    },
    {
      name: 'Other Problem in the list',
      app: '.rows > li:nth-child(2)',
      prototype: '.plist > li:nth-child(2) a',
      below: 'Opened Problem in the list',
      leaveOut: ['space beside the icon']
    },
    {
      name: 'Title of a Problem',
      alongside: 'Other Problem in the list',
      app: '.rows > li:nth-child(2) .row-title',
      prototype: '.plist > li:nth-child(2) b',
      leaveOut: ['width']
    },
    {
      name: 'Statement of a Problem',
      app: '.rows > li:nth-child(2) .row-statement',
      prototype: '.plist > li:nth-child(2) .cs1',
      below: 'Title of a Problem',
      leaveOut: ['width']
    },
    {
      name: 'Number of Ideas',
      alongside: 'Other Problem in the list',
      app: '.rows > li:nth-child(2) .idea-count',
      prototype: '.plist > li:nth-child(2) .num',
      leaveOut: ['width']
    },
    {
      name: 'Building at the end of a Problem',
      alongside: 'Other Problem in the list',
      app: '.rows > li:nth-child(2) .buildings svg',
      prototype: '.plist > li:nth-child(2) .minis svg',
      // It depends on how many Ideas there are, and the icons' measures say
      // nothing about a drawing.
      leaveOut: [
        'distance from the left',
        'icon color',
        'icon line width',
        'icon line ends'
      ]
    },
    {
      name: 'No Ideas yet',
      alongside: 'Opened Problem in the list',
      app: '.rows > li:first-child .no-ideas',
      prototype: '.plist > li:first-child .zero'
    }
  ]
}
