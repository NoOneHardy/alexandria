import {showIdeaGroup} from './show-idea-group.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {addNote} from './add-note.ts'
import {getWayBack} from './get-way-back.ts'
import {expect, type Locator, type Page, test} from '@playwright/test'
import {chooseForEntry} from './choose-for-entry.ts'
import {askQuestion} from './ask-question.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInThroughFake} from './log-in.ts'
import {openNewIdea} from './open-new-idea.ts'
import {openRow} from './open-row.ts'
import {randomSuffix} from './random-suffix.ts'
import {saveFirstStep} from './save-first-step.ts'
import {logOut} from './log-out.ts'

const MARK_BLOCKING =
  'Mark Blocking Must be answered before the Idea can be Shaped'
const WROTE_EARLIER = 'This is what you wrote earlier.'

async function openAnswerForm(page: Page, question: string): Promise<Locator> {
  const questions = await openRow(page, 'Questions')
  await questions
    .getByRole('button', {name: `Answer: ${question}`, exact: true})
    .click()
  return questions.getByRole('textbox', {
    name: `Answer: ${question}`,
    exact: true
  })
}

function locateNewQuestionForm(questions: Locator): {
  ask: Locator
  newQuestion: Locator
  blocking: Locator
} {
  return {
    ask: questions.getByRole('button', {name: 'Ask a Question', exact: true}),
    newQuestion: questions.getByLabel('New Question', {exact: true}),
    blocking: questions.getByRole('checkbox', {name: 'Blocking', exact: true})
  }
}

async function expectIdeaOpen(page: Page, run: string): Promise<void> {
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: `${KETTLE_TITLE} ${run}`,
      exact: true
    })
  ).toBeVisible()
}

test('Escape closes a form and keeps its draft, also over a reload and another page', async ({
  page
}) => {
  const run = randomSuffix()
  const question = `${KETTLE_QUESTION} ${run}`
  await openNewIdea(page, run)
  await askQuestion(page, question)
  const answer = await openAnswerForm(page, question)
  await answer.fill(KETTLE_ANSWER)

  await answer.press('Escape')

  await expect(answer).toHaveCount(0)
  await expect(
    page.getByRole('button', {name: `Answer: ${question}`, exact: true})
  ).toBeFocused()
  await expect(getMessage(page, 'Text discarded')).toHaveCount(0)

  await page.reload()
  await expectIdeaOpen(page, run)
  await expect(answer).toHaveCount(0)
  await expect(await openAnswerForm(page, question)).toHaveValue(KETTLE_ANSWER)
  await expect(page.getByText(WROTE_EARLIER, {exact: true})).toBeVisible()
  await answer.press('Escape')

  await getWayBack(page).click()
  await showIdeaGroup(page, 'Spark')
  await page
    .getByRole('link', {name: `${KETTLE_TITLE} ${run}`, exact: true})
    .click()
  await expect(await openAnswerForm(page, question)).toHaveValue(KETTLE_ANSWER)

  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(getMessage(page, 'Answer saved')).toBeVisible()
  await page.reload()
  await expectIdeaOpen(page, run)
  await page.getByRole('button', {name: 'Questions', exact: true}).click()
  await expect(page.getByText(KETTLE_ANSWER, {exact: true})).toBeVisible()
})

test('Cancel discards a draft and offers to bring it back', async ({page}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  const row = await openRow(page, 'First Step')
  const write = row.getByRole('button', {
    name: 'Write the First Step',
    exact: true
  })
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  await write.click()
  await firstStep.fill(KETTLE_FIRST_STEP)

  await row.getByRole('button', {name: 'Cancel', exact: true}).click()

  await expect(firstStep).toHaveCount(0)
  await expect(write).toBeFocused()
  const discarded = getMessage(page, 'Text discarded')
  await expect(discarded).toBeVisible()
  await write.click()
  await expect(firstStep).toHaveValue('')
  await firstStep.fill(KETTLE_FIRST_STEP)
  await row.getByRole('button', {name: 'Cancel', exact: true}).click()

  await discarded.getByRole('button', {name: 'Undo', exact: true}).click()

  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
  await expect(getMessage(page, 'Your text is back')).toBeVisible()

  await firstStep.fill('')
  await row.getByRole('button', {name: 'Cancel', exact: true}).click()
  await expect(firstStep).toHaveCount(0)
  await expect(discarded).toHaveCount(0)
})

test('a save that an ended session interrupted is one press away after logging in again', async ({
  page,
  context
}) => {
  const run = randomSuffix()
  const renamed = `Remembering kettle ${run}`
  await openNewIdea(page, run)
  await chooseForIdea(page, 'Rename')
  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await title.fill(renamed)
  // Every answer to a logged-in request sets the session cookie again, so an
  // answer that arrives after the cookies were cleared would log the page
  // back in.
  await page.waitForLoadState('networkidle')
  await context.clearCookies()

  await page.getByRole('button', {name: 'Rename', exact: true}).click()

  await page.waitForURL(/\/login\?/)
  await expect(page.getByRole('status')).toHaveText(
    'You were logged out. Log in again to go back to where you were.'
  )
  await logInThroughFake(page)
  await expect(title).toHaveValue(renamed)
  await expect(page.getByText(WROTE_EARLIER, {exact: true})).toBeVisible()
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
})

test('a draft outlives a session that ended, and logging out on purpose removes it', async ({
  page,
  context
}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  const row = await openRow(page, 'First Step')
  const write = row.getByRole('button', {
    name: 'Write the First Step',
    exact: true
  })
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  await write.click()
  await firstStep.fill(KETTLE_FIRST_STEP)
  // Every answer to a logged-in request sets the session cookie again, so an
  // answer that arrives after the cookies were cleared would log the page
  // back in.
  await page.waitForLoadState('networkidle')
  await context.clearCookies()

  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()

  await page.waitForURL(/\/login\?/)
  await expect(page.getByRole('status')).toHaveText(
    'You were logged out. Log in again to go back to where you were.'
  )
  await logInThroughFake(page)
  await expectIdeaOpen(page, run)
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
  await expect(firstStep).toBeFocused()
  await expect(
    page.getByText(
      `${WROTE_EARLIER} The one concrete action that starts the work.`,
      {exact: true}
    )
  ).toBeVisible()
  await page.reload()
  await expectIdeaOpen(page, run)
  await expect(firstStep).toHaveCount(0)
  await openRow(page, 'First Step')
  await write.click()
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
  await firstStep.press('Escape')
  const ideaUrl = page.url()

  await logOut(page)
  await page.waitForURL(/\/login\?/)
  await expect(page.getByRole('status')).toHaveText('You’re logged out.')
  await logInThroughFake(page)
  await page.goto(ideaUrl)

  await expectIdeaOpen(page, run)
  await openRow(page, 'First Step')
  await write.click()
  await expect(firstStep).toHaveValue('')
})

test('a form says that it is saving, and a second press sends nothing more', async ({
  page
}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  let releaseSave = (): void => undefined
  const saveHeld = new Promise<void>((resolve) => {
    releaseSave = resolve
  })
  let saves = 0
  await page.route('**/api/ideas/*/first-step', async (route) => {
    saves++
    await saveHeld
    await route.continue()
  })
  const row = await openRow(page, 'First Step')
  await row
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()
  await row
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill(KETTLE_FIRST_STEP)

  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()

  const saving = row.getByRole('button', {name: 'Saving …', exact: true})
  await expect(saving).toHaveAttribute('aria-disabled', 'true')
  await saving.click({force: true})
  releaseSave()
  await expect(row.getByText(KETTLE_FIRST_STEP, {exact: true})).toBeVisible()
  expect(saves).toBe(1)
})

test('a form says what changed on the Idea meanwhile, keeps the text and saves it once the new version is loaded', async ({
  page
}) => {
  const run = randomSuffix()
  const renamed = `Remembering kettle ${run}`
  await openNewIdea(page, run)
  const elsewhere = await page.context().newPage()
  await elsewhere.goto(page.url())
  await saveFirstStep(elsewhere, KETTLE_FIRST_STEP)
  await addNote(elsewhere, KETTLE_NOTE)
  await elsewhere.close()
  await chooseForIdea(page, 'Rename')
  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await title.fill(renamed)

  await page.getByRole('button', {name: 'Rename', exact: true}).click()

  const alert = page.getByRole('alert')
  await expect(
    alert.getByText(
      'This Idea changed while you had it open, so your change was not saved. What you wrote is still here.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    alert
      .getByRole('list', {name: 'What changed', exact: true})
      .getByRole('listitem')
  ).toHaveText([
    `You: ${KETTLE_NOTE}`,
    `You: Set the First Step: ${KETTLE_FIRST_STEP}`
  ])
  await expect(title).toHaveValue(renamed)
  await expect(
    page.getByRole('button', {name: 'First Step', exact: true})
  ).toHaveAccessibleDescription('Not written yet')

  await alert
    .getByRole('button', {name: 'Load the new version', exact: true})
    .click()

  await expect(getMessage(page, 'The Idea is up to date')).toBeVisible()
  await expect(alert).toHaveCount(0)
  await expect(
    page.getByRole('button', {name: 'First Step', exact: true})
  ).toHaveAccessibleDescription(KETTLE_FIRST_STEP)
  await expect(title).toHaveValue(renamed)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
})

test('a change without a form says at the top of the Idea that it was not saved, and is saved on another try', async ({
  page
}) => {
  const run = randomSuffix()
  const question = `${KETTLE_QUESTION} ${run}`
  await openNewIdea(page, run)
  await askQuestion(page, question)
  await page.route('**/api/ideas/*/questions/*/blocking', (route) =>
    route.fulfill({status: 500})
  )

  await chooseForEntry(page, question, MARK_BLOCKING)

  await expect(page.getByRole('alert')).toContainText(
    'The change was not saved.'
  )
  await expect(getMessage(page, 'Question is Blocking')).toHaveCount(0)

  await page.unroute('**/api/ideas/*/questions/*/blocking')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(getMessage(page, 'Question is Blocking')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('what is chosen beside a text is kept and discarded with it', async ({
  page
}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  const questions = await openRow(page, 'Questions')
  const {ask, newQuestion, blocking} = locateNewQuestionForm(questions)
  await ask.click()
  await newQuestion.fill(KETTLE_QUESTION)
  await blocking.check()

  await newQuestion.press('Escape')
  await page.reload()
  await expectIdeaOpen(page, run)
  await openRow(page, 'Questions')
  await ask.click()

  await expect(newQuestion).toHaveValue(KETTLE_QUESTION)
  await expect(blocking).toBeChecked()

  await questions.getByRole('button', {name: 'Cancel', exact: true}).click()
  await ask.click()

  await expect(newQuestion).toHaveValue('')
  await expect(blocking).not.toBeChecked()
})

test('what is typed and chosen right before Escape is kept', async ({page}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  const questions = await openRow(page, 'Questions')
  const {ask, newQuestion, blocking} = locateNewQuestionForm(questions)
  await ask.click()
  const blockingElement = await blocking.elementHandle()

  // All in one task, so that the page can't render before the Escape.
  await newQuestion.evaluate(
    (field, {checkbox, text}) => {
      ;(field as HTMLTextAreaElement).value = text
      field.dispatchEvent(new InputEvent('input', {bubbles: true}))
      ;(checkbox as HTMLElement).click()
      field.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
      )
    },
    {checkbox: blockingElement, text: KETTLE_QUESTION}
  )
  await expect(newQuestion).toHaveCount(0)
  await expect(ask).toBeFocused()
  await ask.click()

  await expect(newQuestion).toHaveValue(KETTLE_QUESTION)
  await expect(blocking).toBeChecked()
})

test('a kept text that is cleared right before Escape does not come back', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const questions = await openRow(page, 'Questions')
  const {ask, newQuestion} = locateNewQuestionForm(questions)
  await ask.click()
  await newQuestion.fill(KETTLE_QUESTION)
  await newQuestion.press('Escape')
  await ask.click()
  await expect(newQuestion).toHaveValue(KETTLE_QUESTION)

  // All in one task, so that the page can't render before the Escape.
  await newQuestion.evaluate((field) => {
    ;(field as HTMLTextAreaElement).value = ''
    field.dispatchEvent(new InputEvent('input', {bubbles: true}))
    field.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
    )
  })
  await expect(newQuestion).toHaveCount(0)
  await ask.click()

  await expect(newQuestion).toHaveValue('')
})
