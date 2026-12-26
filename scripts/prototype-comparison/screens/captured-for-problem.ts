import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {answerWithoutCapturing} from './answer-without-capturing.ts'
import {buildMessageParts} from './build-message-parts.ts'
import {findSheet} from './find-sheet.ts'

const NEW_IDEA = {
  title: 'Violin stand',
  coreStatement: 'It folds into its case'
}

const getAction = (name: string) =>
  findOnBothSides((page) => page.getByRole('button', {name, exact: true}))

const capture = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await fillCaptureForm(sheet, NEW_IDEA)
  await sheet.getByRole('button', {name: 'Capture', exact: true}).click()
  await page
    .getByRole('button', {
      name: 'Capture another for this Problem',
      exact: true
    })
    .waitFor()
}

/** The message after an Idea was captured from a Problem. */
export const capturedForProblemScreen: ComparedScreen = {
  name: 'captured-for-problem',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page) => {
    await answerWithoutCapturing(page, NEW_IDEA.title)
    await page
      .getByRole('button', {name: 'Capture an Idea for this', exact: true})
      .click()
    await capture(page)
  },
  prototypeAddress: '#/capture/for/p28',
  preparePrototype: capture,
  parts: buildMessageParts([
    {
      name: 'First action',
      alongside: 'Message',
      ...getAction('Open the Idea'),
      leaveOut: ['distance from the left']
    },
    {
      name: 'Second action',
      alongside: 'Message',
      after: 'First action',
      ...getAction('Capture another for this Problem')
    }
  ])
}
