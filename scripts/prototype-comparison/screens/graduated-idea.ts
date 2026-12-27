import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const ROW = {app: 'alx-summary-row', prototype: '.halves .sec'}

/** A Graduated Idea with a Proposal, still one line. */
export const graduatedIdeaScreen: ComparedScreen = {
  name: 'graduated-idea',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prototypeAddress: '#/idea/pencil',
  parts: [
    {name: 'Way back', below: 'window', ...findOnBothSides('.back')},
    {
      name: 'Title',
      below: 'window',
      ...findOnBothSides('main h1'),
      leaveOut: ['height', 'width']
    },
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height']
    },
    {
      name: 'Closed Proposal',
      below: 'Core Statement',
      app: 'alx-core-statement-proposal article',
      prototype: '.proposal',
      // On the phone the longer name of the prototype's Agent wraps.
      leaveOut: ['height', 'space inside top']
    },
    {
      name: 'Button that opens the Proposal',
      alongside: 'Closed Proposal',
      app: 'alx-core-statement-proposal button',
      prototype: '.proposal button',
      leaveOut: ['width', 'height', 'space beside the icon', 'space inside top']
    },
    {
      name: 'Arrow of the closed Proposal',
      alongside: 'Closed Proposal',
      app: 'alx-core-statement-proposal svg',
      prototype: '.proposal svg',
      // It follows the name of the Agent.
      leaveOut: [
        'distance from the left',
        'distance from the top of the part beside it'
      ]
    },
    {
      name: 'What went along',
      below: 'Closed Proposal',
      ...findOnBothSides('main h2:text-is("What went along")')
    },
    {
      name: 'Card',
      below: 'What went along',
      app: 'alx-idea-graduation .card',
      prototype: '.there',
      leaveOut: ['height']
    },
    {
      name: 'Panel with the Building',
      alongside: 'Card',
      app: 'alx-idea-graduation .place',
      prototype: '.where',
      leaveOut: ['corners']
    },
    {
      name: 'Building',
      alongside: 'Panel with the Building',
      app: 'alx-idea-graduation alx-building svg',
      prototype: '.where .growth svg'
    },
    {
      name: 'Address of the Building',
      below: 'Building',
      app: 'alx-idea-graduation .plate',
      prototype: '.where .plate',
      leaveOut: ['width', 'distance from the left']
    },
    {
      name: 'Where the work continues',
      alongside: 'Panel with the Building',
      app: 'alx-idea-graduation .where p',
      prototype: '.where .wl',
      // As wide as the link below it.
      leaveOut: ['width']
    },
    {
      name: 'Link',
      below: 'Where the work continues',
      app: 'alx-idea-graduation .link',
      prototype: '.where .to-l',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Host in the link',
      alongside: 'Link',
      app: 'alx-idea-graduation .link b',
      prototype: '.where .to-l b',
      leaveOut: ['width']
    },
    {
      name: 'When it Graduated',
      below: 'Link',
      app: 'alx-idea-graduation .graduated',
      prototype: '.where .wl >> nth=1',
      leaveOut: ['width', 'space above']
    },
    {
      name: 'Heading of the Hand-off Brief',
      below: 'Panel with the Building',
      ...findOnBothSides('main h3:text-is("Hand-off Brief")')
    },
    {
      name: 'What changed since',
      below: 'Heading of the Hand-off Brief',
      app: 'alx-idea-hand-off-brief .changes',
      prototype: '.chg',
      leaveOut: ['height']
    },
    {
      name: 'Icon of what changed',
      alongside: 'What changed since',
      app: 'alx-idea-hand-off-brief .changes svg',
      prototype: '.chg svg'
    },
    {
      name: 'Open the History',
      alongside: 'What changed since',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Open the History', exact: true})
      ),
      leaveOut: [
        'distance from the left',
        'distance from the top of the part beside it'
      ]
    },
    {
      name: 'Heading in the Hand-off Brief',
      below: 'What changed since',
      app: 'alx-markdown-blocks .heading',
      prototype: '.md .m2'
    },
    {
      name: 'Copy as Markdown',
      below: 'window',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Copy as Markdown', exact: true})
      ),
      leaveOut: ['space above']
    },
    {
      name: 'The Idea as it is now',
      below: 'window',
      ...findOnBothSides('main h2:text-is("The Idea as it is now")'),
      leaveOut: ['space above']
    },
    {
      name: 'Rows',
      app: '.alx-summary-rows',
      prototype: '.halves .secs',
      below: 'The Idea as it is now',
      leaveOut: ['height']
    },
    {name: 'First row', alongside: 'Rows', ...ROW},
    {
      name: 'Name of a row',
      alongside: 'First row',
      app: 'alx-summary-row .title',
      prototype: '.halves .sec .tt'
    }
  ]
}
