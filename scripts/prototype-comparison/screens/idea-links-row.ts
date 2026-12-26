import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {buildAddParts} from './build-add-parts.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Links')
}

/** The Links of an Idea. */
export const ideaLinksRowScreen: ComparedScreen = {
  name: 'idea-links-row',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Links'),
    {
      name: 'Relationship',
      below: 'Open row',
      app: '.relationship',
      prototype: '.items small.muted:has(+ .ln)'
    },
    {
      name: 'Linked Idea',
      below: 'Relationship',
      app: 'alx-idea-links .alx-item-lead',
      prototype: '.items small.muted + .ln',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Remove',
      alongside: 'Relationship',
      app: 'alx-idea-links .alx-icon-button',
      prototype: '.items li:has(small.muted + .ln) .ib'
    },
    {
      name: 'Icon of Remove',
      alongside: 'Remove',
      app: 'alx-idea-links .alx-icon-button svg',
      prototype: '.items li:has(small.muted + .ln) .ib svg'
    },
    {
      name: 'Second Link',
      below: 'Linked Idea',
      app: 'alx-idea-links li >> nth=1',
      prototype: '.items > li:has(small.muted + .ln) >> nth=1',
      leaveOut: ['height', 'space beside the icon']
    },
    ...buildAddParts('Link another Idea', 'Second Link')
  ]
}
