import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildAddParts} from './build-add-parts.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Questions')
}

/** An open Blocking Question, an open one and an answered one. */
export const ideaQuestionsRowScreen: ComparedScreen = {
  name: 'idea-questions-row',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Questions'),
    {
      name: 'Blocking',
      below: 'Open row',
      app: '.blocking',
      prototype: '.tag.block'
    },
    {
      name: 'Icon of Blocking',
      alongside: 'Blocking',
      app: '.blocking svg',
      prototype: '.tag.block svg'
    },
    {
      name: 'Question',
      below: 'Blocking',
      app: '.alx-items .alx-item-lead',
      prototype: '.items .qt',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Answer',
      below: 'Question',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: /^Answer: /}).first()
      )
    },
    {
      name: 'More',
      alongside: 'Blocking',
      app: '.alx-items .alx-icon-button',
      prototype: (page) =>
        page
          .locator('.items')
          .getByRole('button', {name: /^More for “/})
          .first()
    },
    {
      name: 'Second Question',
      below: 'Answer',
      app: (page) =>
        page
          .getByRole('list', {name: 'Questions'})
          .getByRole('listitem')
          .nth(1),
      prototype: (page) => page.locator('.items:has(.tag.block) > li').nth(1),
      leaveOut: ['height', 'space beside the icon']
    },
    {
      name: 'Text of the answer',
      below: 'Second Question',
      app: (page) => page.locator('alx-idea-question alx-long-text p'),
      prototype: (page) => page.locator('.items:has(.tag.block) .prose p'),
      leaveOut: ['width', 'height', 'space above']
    },
    ...buildAddParts('Ask a Question', 'Text of the answer')
  ]
}
