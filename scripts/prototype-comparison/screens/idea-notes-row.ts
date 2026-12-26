import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {buildAddParts} from './build-add-parts.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Notes')
}

/** The Notes of an Idea. */
export const ideaNotesRowScreen: ComparedScreen = {
  name: 'idea-notes-row',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Notes'),
    ...buildAddParts('Write a Note', 'Open row'),
    {
      name: 'Note',
      below: 'Write a Note',
      app: 'alx-idea-notes li',
      prototype: '.notes > li',
      leaveOut: ['height']
    },
    {
      name: 'Text of the Note',
      alongside: 'Note',
      app: 'alx-idea-notes li p',
      prototype: '.notes .prose p',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Show all',
      below: 'Text of the Note',
      app: 'alx-idea-notes li button',
      prototype: '.notes li button'
    },
    {
      name: 'Who wrote it',
      below: 'Show all',
      app: 'alx-contribution-origin',
      prototype: '.notes > li > small',
      leaveOut: ['width']
    },
    {
      name: 'Second Note',
      below: 'Who wrote it',
      app: 'alx-idea-notes li >> nth=1',
      prototype: '.notes > li >> nth=1',
      leaveOut: ['height']
    }
  ]
}
