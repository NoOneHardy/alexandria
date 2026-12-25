import {expect, type Page} from '@playwright/test'
import {expectCapturedIdea} from './expect-captured-idea.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getMessage} from './get-message.ts'
import {openCapture} from './open-capture.ts'

/** Captures an Idea over the list of Ideas and puts the message away. */
export async function captureIdea(
  page: Page,
  title: string,
  coreStatement: string,
  ideaType = 'Software'
): Promise<void> {
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement, ideaType})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(form).toBeHidden()
  const message = getMessage(page, `“${title}” is captured as a Spark`)
  await message.getByRole('button', {name: 'Dismiss', exact: true}).click()
  await expectCapturedIdea(page, title)
}
