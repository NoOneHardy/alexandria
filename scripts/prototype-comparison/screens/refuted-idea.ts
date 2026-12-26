import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** An Assumption was Refuted lately, and the Scale is missing. */
export const refutedIdeaScreen: ComparedScreen = {
  name: 'refuted-idea',
  design: 'graduate-an-idea',
  appAddress: ({refutedIdea}) => refutedIdea,
  prototypeAddress: '#/idea/bench',
  parts: [
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Warning',
      below: 'Core Statement',
      app: 'alx-idea-refuted-assumptions section',
      prototype: '.refuted',
      leaveOut: ['height']
    },
    {
      name: 'Heading of the warning',
      alongside: 'Warning',
      app: 'alx-idea-refuted-assumptions h2',
      prototype: '.refuted h2'
    },
    {
      name: 'Icon of the warning',
      alongside: 'Heading of the warning',
      app: 'alx-idea-refuted-assumptions h2 svg',
      prototype: '.refuted h2 svg'
    },
    {
      name: 'Refuted Assumption',
      below: 'Heading of the warning',
      app: 'alx-idea-refuted-assumptions b',
      prototype: '.refuted p b',
      leaveOut: ['width', 'height', 'space above']
    },
    {
      name: 'Note',
      below: 'Refuted Assumption',
      app: 'alx-idea-refuted-assumptions .note',
      prototype: '.refuted p.muted',
      leaveOut: ['width', 'height', 'space above']
    },
    {
      name: 'Change state or note',
      below: 'Note',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Change state or note:'})
      )
    },
    {
      name: 'Rewrite the Core Statement',
      below: 'Change state or note',
      ...findOnBothSides((page) =>
        page.getByRole('button', {
          name: 'Rewrite the Core Statement',
          exact: true
        })
      )
    },
    {
      name: 'Rows',
      below: 'Warning',
      app: '.alx-summary-rows',
      prototype: '.secs',
      leaveOut: ['height'],
      onlyOn: 'desktop'
    },
    {
      name: 'Stage card',
      below: 'Warning',
      app: (page) => page.getByRole('region', {name: 'Stage', exact: true}),
      prototype: 'aside',
      leaveOut: ['height', 'space inside left'],
      onlyOn: 'phone'
    },
    {
      name: 'Panel with the Buildings',
      below: 'window',
      ...findOnBothSides('.growth'),
      leaveOut: ['corners', 'space above', 'space inside left']
    },
    {
      name: 'First drawing of the next stage',
      alongside: 'Panel with the Buildings',
      app: '.outlines svg',
      prototype: '.pair svg'
    },
    {
      name: 'Second drawing of the next stage',
      alongside: 'Panel with the Buildings',
      app: '.outlines alx-building:last-child svg',
      prototype: '.pair svg:last-child'
    },
    {
      name: 'Name of the next stage',
      alongside: 'Panel with the Buildings',
      app: '.growth .next .stage-name',
      prototype: '.growth .to b',
      leaveOut: ['space inside left']
    },
    {
      name: 'Missing requirement',
      below: 'Panel with the Buildings',
      app: '.gates .alx-requirement',
      prototype: '.gates .todo'
    },
    {
      name: 'Arrow of a missing requirement',
      alongside: 'Missing requirement',
      app: '.gates .alx-requirement svg',
      prototype: '.gates .todo svg'
    }
  ]
}
