import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The card that leads the start page, up to its decision and "Next". */
export const buildCardParts = (): ComparedPart[] => [
  {
    name: 'Card',
    app: 'alx-needs-you-card section',
    prototype: '.lead',
    below: 'window',
    // How much its texts need.
    leaveOut: ['height', 'space inside left']
  },
  {
    name: 'Panel with the Buildings',
    ...findOnBothSides('.growth'),
    alongside: 'Card',
    // As high as the card; centred drawings follow their captions' width.
    leaveOut: ['height', 'space inside left', 'space inside top']
  },
  {
    name: 'Drawing of the stage',
    ...findOnBothSides((page) =>
      page.locator('.growth figure').first().locator('svg')
    ),
    alongside: 'Panel with the Buildings',
    leaveOut: [
      'icon color',
      'icon line width',
      'icon line ends',
      'distance from the left',
      'distance from the top of the part beside it'
    ]
  },
  {
    name: 'Name of the stage',
    app: (page) => page.locator('.growth .stage-name').first(),
    prototype: (page) => page.locator('.growth figcaption b').first(),
    alongside: 'Panel with the Buildings',
    leaveOut: [
      'width',
      'distance from the left',
      'distance from the top of the part beside it'
    ]
  },
  {
    name: 'Title',
    ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
    below: 'window',
    leaveOut: ['width', 'height']
  },
  {
    name: 'Core Statement',
    app: '.core-statement',
    prototype: '.lead .cs',
    below: 'Title',
    leaveOut: ['width', 'height'],
    onlyOn: 'desktop'
  },
  {
    name: 'Heading of the decision',
    app: 'alx-needs-you-card h2',
    prototype: '.lead h2',
    below: 'Title',
    leaveOut: ['width', 'height', 'space above']
  }
]
