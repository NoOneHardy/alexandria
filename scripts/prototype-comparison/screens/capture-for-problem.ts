import type {ComparedScreen} from '../compared-screen.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

/** The capture form, opened from a Problem. */
export const captureForProblemScreen: ComparedScreen = {
  name: 'capture-for-problem',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page) => {
    await page
      .getByRole('button', {name: 'Capture an Idea for this', exact: true})
      .click()
    await page.getByText('For the Problem', {exact: true}).waitFor()
  },
  prototypeAddress: '#/capture/for/p28',
  parts: [
    sheetHeadPart,
    {
      name: 'The Problem',
      app: '.for-problem',
      prototype: '.forline',
      below: 'Head of the sheet'
    },
    {
      name: 'For the Problem',
      app: '.for-problem-label',
      prototype: '.forline small',
      alongside: 'The Problem',
      leaveOut: ['width']
    },
    {
      name: 'Its Title',
      app: '.for-problem-title',
      prototype: '.forline b',
      below: 'For the Problem',
      leaveOut: ['width']
    },
    {
      name: 'Don’t link it',
      app: '.for-problem button',
      prototype: '.forline .ib',
      alongside: 'The Problem'
    },
    {
      name: 'Icon of Don’t link it',
      app: '.for-problem svg',
      prototype: '.forline .ib svg',
      alongside: 'Don’t link it'
    },
    ...buildFieldParts('Title', {below: 'The Problem'})
  ]
}
