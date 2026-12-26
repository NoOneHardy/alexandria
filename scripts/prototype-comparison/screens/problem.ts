import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** An opened Problem with Ideas, on the phone on a page of its own. */
export const problemScreen: ComparedScreen = {
  name: 'problem',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prototypeAddress: '#/problem/p20',
  parts: [
    {
      name: 'Way back',
      app: '.alx-button-back',
      prototype: '.back',
      below: 'window',
      onlyOn: 'phone'
    },
    {
      name: 'Icon of the way back',
      alongside: 'Way back',
      app: '.alx-button-back svg',
      prototype: '.back svg',
      onlyOn: 'phone'
    },
    {
      name: 'Problem',
      app: (page) => page.getByRole('region', {name: 'Problem: '}),
      // On the desktop the column around it is the surface.
      prototype: '.rcol, .detail',
      below: 'window',
      leaveOut: ['height']
    },
    {
      name: 'Title',
      app: '.title',
      prototype: '.ptitle',
      below: 'window',
      leaveOut: ['height']
    },
    {
      name: 'Statement',
      app: '.statement',
      prototype: '.pstate',
      below: 'Title',
      leaveOut: ['height']
    },
    {
      name: 'More',
      alongside: 'Title',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'More for this Problem', exact: true})
      )
    },
    {
      name: 'Icon of More',
      alongside: 'More',
      ...findOnBothSides((page) =>
        page
          .getByRole('button', {name: 'More for this Problem', exact: true})
          .locator('svg')
      )
    },
    {
      name: 'Capture an Idea for this',
      below: 'Statement',
      ...findOnBothSides((page) => page.getByText('Capture an Idea for this'))
    },
    {
      name: 'Icon of Capture an Idea for this',
      alongside: 'Capture an Idea for this',
      ...findOnBothSides((page) =>
        page.getByText('Capture an Idea for this').locator('svg')
      )
    },
    {
      name: 'Link an existing Idea',
      after: 'Capture an Idea for this',
      alongside: 'Capture an Idea for this',
      ...findOnBothSides((page) => page.getByText('Link an existing Idea'))
    },
    {
      name: 'Street',
      below: 'Capture an Idea for this',
      ...findOnBothSides('.street'),
      // It fills what the statement leaves of the surface, and ends below the
      // longest Title.
      leaveOut: ['height', 'space inside left']
    },
    {
      name: 'Drawing of an Idea',
      alongside: 'Street',
      ...findOnBothSides('.street svg'),
      // The prototype draws the street into it, the app beside it.
      leaveOut: [
        'width',
        'distance from the left',
        'icon color',
        'icon line width',
        'icon line ends'
      ]
    },
    {
      name: 'Title of an Idea',
      app: '.street .idea-title',
      prototype: '.street b',
      below: 'Drawing of an Idea',
      leaveOut: [
        'width',
        'height',
        'distance from the left',
        'space inside left'
      ]
    },
    {
      name: 'Stage of an Idea',
      app: '.street .stage',
      prototype: '.street small',
      below: 'Title of an Idea',
      leaveOut: ['width', 'distance from the left', 'space inside left']
    }
  ]
}
