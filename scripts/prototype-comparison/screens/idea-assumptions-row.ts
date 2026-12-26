import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {buildAddParts} from './build-add-parts.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Assumptions')
}

/** An Untested Assumption and a Confirmed one with its note. */
export const ideaAssumptionsRowScreen: ComparedScreen = {
  name: 'idea-assumptions-row',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Assumptions'),
    {
      name: 'Assumption',
      below: 'Open row',
      app: 'alx-idea-assumption .alx-item-lead',
      prototype: '.items:has(.st-untested) .qt',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Untested',
      below: 'Assumption',
      app: '.alx-tag.untested',
      prototype: '.st-untested'
    },
    {
      name: 'Icon of Untested',
      alongside: 'Untested',
      app: '.alx-tag.untested svg',
      prototype: '.st-untested svg'
    },
    {
      name: 'More',
      alongside: 'Assumption',
      app: 'alx-idea-assumption .alx-icon-button',
      prototype: '.items:has(.st-untested) .ib'
    },
    {
      name: 'Second Assumption',
      below: 'Untested',
      app: (page) =>
        page
          .getByRole('list', {name: 'Assumptions'})
          .getByRole('listitem')
          .nth(1),
      prototype: '.items:has(.st-untested) > li >> nth=1',
      leaveOut: ['height']
    },
    {
      name: 'Confirmed',
      below: 'Second Assumption',
      app: '.alx-tag.confirmed',
      prototype: '.st-confirmed',
      leaveOut: ['space above']
    },
    {
      name: 'Icon of Confirmed',
      alongside: 'Confirmed',
      app: '.alx-tag.confirmed svg',
      prototype: '.st-confirmed svg'
    },
    {
      name: 'Note',
      below: 'Confirmed',
      app: 'alx-idea-assumption alx-long-text p',
      prototype: '.items:has(.st-untested) .prose p',
      leaveOut: ['width', 'height']
    },
    ...buildAddParts('Add an Assumption', 'Note')
  ]
}
