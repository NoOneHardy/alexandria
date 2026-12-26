import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const openForm = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Questions'}).first().click()
  await page.getByRole('button', {name: 'Ask a Question'}).click()
  await page.getByRole('textbox', {name: 'New Question', exact: true}).waitFor()
}

const buildButton = (
  name: string,
  position: {below: string} | {alongside: string; after: string}
): ComparedPart => ({
  name,
  app: (page) => page.locator('form').getByRole('button', {name, exact: true}),
  prototype: (page) =>
    page.locator('form').getByRole('button', {name, exact: true}),
  ...position
})

// The rows' own parts, which their ticket gives the look of the prototype.
const ROWS_ISSUE = 558

/** The form that opens on an Idea's page, here for a new Question. */
export const ideaQuestionFormScreen: ComparedScreen = {
  name: 'idea-question-form',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: openForm,
  prototypeAddress: '#/idea/drip',
  preparePrototype: openForm,
  parts: [
    {
      name: 'Open row',
      below: 'window',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Questions'}).first()
      )
    },
    {
      name: 'Question',
      leftToIssue: ROWS_ISSUE,
      below: 'Open row',
      app: '.alx-row-lead',
      prototype: '.items .qt',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Answer',
      leftToIssue: ROWS_ISSUE,
      app: 'alx-idea-question alx-long-text p',
      prototype: '.items .prose p',
      below: 'Question',
      leaveOut: ['width', 'height']
    },
    {
      name: 'More for a Question',
      leftToIssue: ROWS_ISSUE,
      alongside: 'Question',
      app: 'alx-idea-question button',
      prototype: '.items .ib'
    },
    {
      name: 'Icon of More for a Question',
      leftToIssue: ROWS_ISSUE,
      alongside: 'More for a Question',
      app: 'alx-idea-question button svg',
      prototype: '.items .ib svg'
    },
    {
      name: 'Form',
      leftToIssue: ROWS_ISSUE,
      below: 'Answer',
      ...findOnBothSides('form')
    },
    {
      name: 'Label',
      alongside: 'Form',
      app: (page) => page.locator('form').getByText('New Question'),
      prototype: 'form > label:first-child',
      leaveOut: ['width']
    },
    {
      name: 'Field',
      app: 'form textarea',
      prototype: 'form textarea',
      below: 'Label'
    },
    {
      name: 'Checkbox',
      leftToIssue: ROWS_ISSUE,
      ...findOnBothSides('form input[type=checkbox]'),
      below: 'Field'
    },
    {
      name: 'Text of the checkbox',
      leftToIssue: ROWS_ISSUE,
      alongside: 'Checkbox',
      app: (page) => page.locator('form').getByText('Blocking', {exact: true}),
      prototype: 'form .opt span',
      after: 'Checkbox',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Hint of the checkbox',
      leftToIssue: ROWS_ISSUE,
      alongside: 'Checkbox',
      app: (page) => page.locator('form').getByText('be answered before'),
      prototype: 'form .opt small',
      after: 'Checkbox',
      leaveOut: ['width']
    },
    {
      ...buildButton('Add Question', {below: 'Hint of the checkbox'}),
      leftToIssue: ROWS_ISSUE
    },
    buildButton('Cancel', {alongside: 'Add Question', after: 'Add Question'})
  ]
}
