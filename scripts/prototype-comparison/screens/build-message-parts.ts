import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import type {Measure} from '../measure.ts'

const getDismiss = (page: Page) =>
  page.getByRole('button', {name: 'Dismiss', exact: true})

// The message stands in the middle, so its text sets where everything starts.
const MOVED_BY_TEXT: readonly Measure[] = ['distance from the left']

/** What every message shows, around the actions it offers. */
export const buildMessageParts = (
  actions: readonly ComparedPart[]
): ComparedPart[] => [
  {
    name: 'Message',
    app: 'alx-message .bar',
    prototype: '.toast',
    below: 'window',
    leaveOut: [...MOVED_BY_TEXT, 'width']
  },
  {
    name: 'Text of the message',
    alongside: 'Message',
    app: 'alx-message .text',
    prototype: '.toast > span',
    leaveOut: [...MOVED_BY_TEXT, 'width']
  },
  ...actions,
  {
    name: 'Dismiss',
    alongside: 'Message',
    ...findOnBothSides(getDismiss),
    leaveOut: MOVED_BY_TEXT
  },
  {
    name: 'Icon of Dismiss',
    alongside: 'Dismiss',
    ...findOnBothSides((page) => getDismiss(page).locator('svg')),
    leaveOut: MOVED_BY_TEXT
  }
]
