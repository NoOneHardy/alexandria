import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Assumptions')
}

/** A Refuted Assumption. */
export const ideaRefutedAssumptionScreen: ComparedScreen = {
  name: 'idea-refuted-assumption',
  design: 'graduate-an-idea',
  appAddress: ({blockedIdea}) => blockedIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/lendapp',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Assumptions'),
    {
      name: 'Assumption',
      below: 'Open row',
      app: 'alx-idea-assumption .alx-item-lead',
      prototype: '.items:has(.st-refuted) .qt',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Refuted',
      below: 'Assumption',
      app: '.alx-tag.refuted',
      prototype: '.st-refuted'
    },
    {
      name: 'Icon of Refuted',
      alongside: 'Refuted',
      app: '.alx-tag.refuted svg',
      prototype: '.st-refuted svg'
    }
  ]
}
