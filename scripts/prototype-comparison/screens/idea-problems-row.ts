import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {buildAddParts} from './build-add-parts.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Problems')
}

/** The Problems of an Idea. */
export const ideaProblemsRowScreen: ComparedScreen = {
  name: 'idea-problems-row',
  design: 'problems',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Problems'),
    {
      name: 'Problem',
      below: 'Open row',
      app: '.alx-items a',
      prototype: '.items a.ln',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Statement',
      below: 'Problem',
      app: '.alx-items p',
      prototype: '.items p',
      leaveOut: ['width', 'height']
    },
    {
      name: 'More',
      alongside: 'Problem',
      app: '.alx-items .alx-icon-button',
      prototype: '.items .ib'
    },
    {
      name: 'Icon of More',
      alongside: 'More',
      app: '.alx-items .alx-icon-button svg',
      prototype: '.items .ib svg'
    },
    ...buildAddParts('Link a Problem', 'Statement')
  ]
}
