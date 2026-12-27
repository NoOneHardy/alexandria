import type {Page} from '@playwright/test'
import {getVillageTimeline} from '../../../e2e/get-village-timeline.ts'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import type {Measure} from '../measure.ts'

// The dates and what happened on them are of different lengths.
const SET_BY_THE_DATE: readonly Measure[] = ['width', 'distance from the left']

const SHARED_PARTS: readonly ComparedPart[] = [
  {name: 'Timeline', ...findOnBothSides(getVillageTimeline), below: 'window'},
  {
    name: 'Date',
    app: 'alx-village-timeline .date',
    prototype: '.vline p b',
    alongside: 'Timeline',
    leaveOut: ['width']
  },
  {
    name: 'Last change',
    app: 'alx-village-timeline .last-change',
    prototype: '.vline p > span:not(.vkey)',
    alongside: 'Date',
    leaveOut: SET_BY_THE_DATE
  },
  {
    name: 'Slider',
    ...findOnBothSides((page) => page.getByRole('slider')),
    alongside: 'Timeline'
  },
  {
    name: 'Dots',
    app: 'alx-village-timeline .dots',
    prototype: '.vdots',
    alongside: 'Slider'
  },
  {
    name: 'First dot',
    app: 'alx-village-timeline .dots > :first-child',
    prototype: '.vdots > :first-child',
    alongside: 'Dots'
  },
  {
    name: 'Months',
    app: 'alx-village-timeline .months',
    prototype: '.vmonths',
    below: 'Slider',
    leaveOut: ['space inside left']
  }
]

const PIN_PARTS: readonly ComparedPart[] = [
  {
    name: 'What a pin means',
    app: 'alx-village-timeline .key',
    prototype: '.vkey',
    alongside: 'Date'
  },
  {
    name: 'Pin',
    app: 'alx-village-timeline .pin',
    prototype: '.vkey .pin',
    alongside: 'What a pin means'
  }
]

const BACK_TO_TODAY: ComparedPart = {
  name: 'Back to today',
  ...findOnBothSides((page) =>
    page.getByRole('button', {name: 'Back to today', exact: true})
  ),
  alongside: 'Date'
}

/** The timeline today, on a day in the past or while it plays. */
export function buildTimelineParts(
  state: 'today' | 'past' | 'playing'
): ComparedPart[] {
  return [
    ...SHARED_PARTS,
    ...buildPlayParts(state === 'playing' ? 'Pause' : 'Watch the Village grow'),
    ...(state === 'today' ? PIN_PARTS : [BACK_TO_TODAY])
  ]
}

function buildPlayParts(name: string): ComparedPart[] {
  const getButton = (page: Page) =>
    page.getByRole('button', {name, exact: true})
  return [
    {name, ...findOnBothSides(getButton), alongside: 'Timeline'},
    {
      name: `Icon of ${name}`,
      ...findOnBothSides((page) => getButton(page).locator('svg')),
      alongside: name
    }
  ]
}
