import {showIdeaGroup} from './show-idea-group.ts'
import {expect, type Page, test} from '@playwright/test'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {expectCapturedIdea} from './expect-captured-idea.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getAddAsNew} from './get-add-as-new.ts'
import {getAddMore} from './get-add-more.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {getMessage} from './get-message.ts'
import {getOpenedIdea} from './get-opened-idea.ts'
import {getNewProblem} from './get-new-problem.ts'
import {getProblemSearch} from './get-problem-search.ts'
import {getProblemToLink} from './get-problem-to-link.ts'
import {getScaleChoice} from './get-scale-choice.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInThroughFake} from './log-in.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'
import {openCapture} from './open-capture.ts'
import {openRow} from './open-row.ts'
import {randomSuffix} from './random-suffix.ts'
import {writeNewProblem} from './write-new-problem.ts'

const IDEAS_ROUTE = '**/api/ideas'
const PHONE = {width: 390, height: 780}
const KEYBOARD_HEIGHT = 330

const getCaptureButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', {name: 'Capture', exact: true})
const getCaptureForm = (page: Page) =>
  page.getByRole('dialog', {name: 'Capture an Idea', exact: true})

test('a person captures a Spark from the keyboard and is back where they were', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)

  await getCaptureButton(page).press('Enter')
  const form = getCaptureForm(page)
  await expect(form).toHaveAccessibleDescription(
    'Needs Title, Core Statement, Idea Type'
  )
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await page.keyboard.type(title)
  await page.keyboard.press('Enter')
  await expect(form.getByLabel('Core Statement', {exact: true})).toBeFocused()
  await page.keyboard.type(idea)
  await expect(form).toHaveAccessibleDescription('Needs Idea Type')
  await expect(form.getByRole('radio', {checked: true})).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(
    form.getByRole('radio', {name: 'Software', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Space')
  await expect(form).toHaveAccessibleDescription('Ready to capture')
  await page.keyboard.press('Control+Enter')

  await expect(form).toBeHidden()
  await expect(getCaptureButton(page)).toBeFocused()
  await expect(
    getMessage(page, `“${title}” is captured as a Spark`)
  ).toBeVisible()
  await showIdeaGroup(page, 'Spark')
  const entry = page
    .getByRole('list', {name: 'Spark', exact: true})
    .getByRole('listitem')
    .filter({hasText: title})
  await expect(entry.getByText(idea, {exact: true})).toBeVisible()
  await expect(
    entry.getByRole('img', {name: 'Software, Spark', exact: true})
  ).toBeVisible()
})

test('a person captures over another screen, opens the Idea and captures another', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const second = `Bedtime lamp ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  const form = await openCapture(page)
  await expect(page).toHaveURL('/problems(sheet:capture)')
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/problems')
  await getMessage(page, `“${title}” is captured as a Spark`)
    .getByRole('button', {name: 'Capture another', exact: true})
    .click()
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue('')
  await fillCaptureForm(form, {
    title: second,
    coreStatement: `A lamp that dims at bedtime ${run}`
  })
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await getMessage(page, `“${second}” is captured as a Spark`)
    .getByRole('button', {name: 'Open the Idea', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: second, exact: true})
  ).toBeVisible()
  await expect(
    getMessage(page, `“${second}” is captured as a Spark`)
  ).toBeHidden()
})

test('a person captures a Spark with its Scale and a Problem', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, problem)
  await page.goto('/ideas')
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title,
    coreStatement: `${KETTLE_STATEMENT} ${run}`
  })

  const more = getAddMore(form)
  await more.click()
  const large = form.getByRole('button', {
    name: 'Large More people, money or time',
    exact: true
  })
  await large.click()
  await expect(large).toHaveAttribute('aria-pressed', 'true')
  await large.click()
  await expect(large).toHaveAttribute('aria-pressed', 'false')
  await large.click()
  const linkProblem = form.getByRole('button', {
    name: 'Link a Problem',
    exact: true
  })
  await linkProblem.click()
  const search = form.getByRole('searchbox', {
    name: 'Which Problem does it address?',
    exact: true
  })
  await expect(search).toBeFocused()
  await search.press('Escape')
  await expect(search).toBeHidden()
  await expect(linkProblem).toBeFocused()
  await linkProblem.click()
  await search.fill(problem)
  await form
    .getByRole('button')
    .filter({has: page.getByText(problem, {exact: true})})
    .click()
  await expect(
    form.getByRole('button', {name: 'Link another Problem', exact: true})
  ).toBeFocused()
  await more.click()
  await expect(more).toHaveAccessibleName('Add more Scale Large, 1 Problem')
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expectCapturedIdea(page, title)
  await page.getByRole('link', {name: title, exact: true}).click()
  await openRow(page, 'Scale')
  await expect(getScaleChoice(page, 'Large')).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await openRow(page, 'Problems')
  await expect(
    page.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
})

test('a person writes a new Problem while capturing, and both are saved together', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `Forgotten ${run}tea`
  const similar = `Lukewarm ${run}tea`
  await logInAndOpenIdeas(page)
  await addProblem(page, similar, `Nobody drinks ${run}tea by then`)
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title,
    coreStatement: `${KETTLE_STATEMENT} ${run}`
  })
  await getAddMore(form).click()
  await form.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  const search = getProblemSearch(form)
  await search.fill(similar)
  await expect(getProblemToLink(form, similar)).toBeVisible()
  await expect(getAddAsNew(form, similar)).toBeHidden()
  await search.fill(problem)
  await getAddAsNew(form, problem).click()

  const fields = getNewProblem(form)
  await expect(search).toBeHidden()
  await expect(fields.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(fields.getByLabel('Title', {exact: true})).toHaveValue(problem)
  await expect(form).toHaveAccessibleDescription('Finish the new Problem')
  await expect(
    fields.getByRole('button', {name: `Link ${similar} instead`, exact: true})
  ).toBeVisible()
  await page.keyboard.press('Enter')
  const statement = fields.getByLabel('Statement', {exact: true})
  await expect(statement).toBeFocused()
  await page.keyboard.press('Control+Enter')
  await expect(fields.getByRole('alert')).toHaveText(
    'Say in a sentence what the Problem is.'
  )
  await expect(statement).toBeFocused()
  await statement.fill(`The ${run}tea is forgotten`)

  // Going back keeps the text, and capturing waits for a decision.
  await page.keyboard.press('Escape')
  await expect(fields).toBeHidden()
  await expect(search).toBeFocused()
  await expect(search).toHaveValue(problem)
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  const resume = form.getByRole('button', {name: 'Continue', exact: true})
  await expect(resume).toBeFocused()
  await expect(form.getByRole('alert')).toHaveText(
    'Continue or discard it before you capture.'
  )
  await resume.click()
  await expect(statement).toHaveValue(`The ${run}tea is forgotten`)
  await statement.press('Control+Enter')

  const linked = form.getByRole('list', {name: 'Linked Problems', exact: true})
  await expect(linked).toContainText('New, saved together with the Idea')
  await expect(
    form.getByRole('button', {name: 'Link another Problem', exact: true})
  ).toBeFocused()
  await form
    .getByRole('button', {name: `Change ${problem}`, exact: true})
    .click()
  await expect(linked).toBeHidden()
  const change = getNewProblem(form, 'Change the new Problem')
  await change.getByLabel('Title', {exact: true}).fill(`${problem} again`)
  await change
    .getByRole('button', {name: 'Keep the change', exact: true})
    .click()
  await expect(linked).toContainText(`${problem} again`)
  await expect(form).toHaveAccessibleDescription('Ready to capture')
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await getMessage(
    page,
    `“${title}” is captured as a Spark, and “${problem} again” is added`
  )
    .getByRole('button', {name: 'Open the Idea', exact: true})
    .click()
  await openRow(page, 'Problems')
  await expect(
    page.getByRole('link', {name: `${problem} again`, exact: true})
  ).toBeVisible()
})

test('a person links the Problem that has the Title of a new one, and drops an unfinished one', async ({
  page
}) => {
  const run = randomSuffix()
  const existing = `Cold ${run}tea`
  await logInAndOpenIdeas(page)
  await addProblem(page, existing)
  const form = await openCapture(page)
  await getAddMore(form).click()
  const linkProblem = form.getByRole('button', {
    name: 'Link a Problem',
    exact: true
  })
  await linkProblem.click()
  await getProblemSearch(form).fill(`Dark ${run}hall`)
  await getAddAsNew(form, `Dark ${run}hall`).click()
  const fields = getNewProblem(form)
  await fields
    .getByRole('button', {name: 'Back to the search', exact: true})
    .click()
  await form.getByRole('button', {name: 'Discard', exact: true}).click()
  const search = getProblemSearch(form)
  await expect(search).toBeFocused()
  await expect(
    form.getByRole('button', {name: 'Continue', exact: true})
  ).toBeHidden()

  await search.fill(`Dark ${run}hall`)
  await getAddAsNew(form, `Dark ${run}hall`).click()
  await fields.getByLabel('Title', {exact: true}).fill(existing)
  await fields.getByRole('button', {name: 'Link that one', exact: true}).click()

  await expect(fields).toBeHidden()
  await expect(
    form.getByRole('button', {name: `Unlink ${existing}`, exact: true})
  ).toBeVisible()
  await form
    .getByRole('button', {name: `Unlink ${existing}`, exact: true})
    .click()
  await expect(linkProblem).toBeFocused()
})

test('a new Problem that is added without its Idea is linked by the next try', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `Cold ${run}tea`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await writeNewProblem(form, problem)
  await page.route(IDEAS_ROUTE, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({status: 429, json: {}})
      : route.fallback()
  )
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(form.getByRole('alert')).toHaveText(
    'The new Problem is added, but the Idea was not captured. Everything you typed is still here, and the Problem stays linked.'
  )
  await expect(
    form.getByRole('button', {name: `Unlink ${problem}`, exact: true})
  ).toBeVisible()
  await expect(
    form.getByRole('button', {name: `Change ${problem}`, exact: true})
  ).toBeHidden()

  await page.unroute(IDEAS_ROUTE)
  await form.getByRole('button', {name: 'Try again', exact: true}).click()
  await expect(
    getMessage(
      page,
      `“${title}” is captured as a Spark, and “${problem}” is added`
    )
  ).toBeVisible()
  await page.goto('/problems')
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problem, exact: true})
  ).toHaveCount(1)
})

test('a person captures an Other Idea outside the Lifecycle', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `Rain ${run}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title,
    coreStatement: `A stray thought about rain ${run}`,
    ideaType: 'Other'
  })
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    getMessage(page, `“${title}” is captured outside the Lifecycle`)
  ).toBeVisible()
  await getIdeaGroup(page, 'Other').click()
  await expect(
    page
      .getByRole('list', {name: 'Other', exact: true})
      .getByRole('listitem')
      .filter({hasText: title})
      .getByRole('img', {name: 'Other', exact: true})
  ).toBeVisible()
})

test('only Cancel, Escape and Back close the form, and each discards its text', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const closeForm = [
    () =>
      getCaptureForm(page)
        .getByRole('button', {name: 'Cancel', exact: true})
        .click(),
    () => page.keyboard.press('Escape'),
    () => page.goBack()
  ]
  for (const close of closeForm) {
    const form = await openCapture(page)
    const title = form.getByLabel('Title', {exact: true})
    await expect(title).toHaveValue('')
    await title.fill(KETTLE_TITLE)
    await page.mouse.click(5, 400)
    await expect(form).toBeVisible()

    await close()

    await expect(form).toBeHidden()
    await expect(page).toHaveURL('/ideas')
    await expect(getCaptureButton(page)).toBeFocused()
  }
  await expect(
    page.getByRole('button', {name: 'Undo', exact: true})
  ).toHaveCount(0)
})

test('the form opens by its address, over the Ideas', async ({page}) => {
  await page.goto('/capture')
  await logInThroughFake(page)
  const form = getCaptureForm(page)
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()

  await page.keyboard.press('Escape')

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/ideas')
})

test('a person is told what is missing, with the focus on the first of it', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  const capture = form.getByRole('button', {name: 'Capture', exact: true})
  await form.getByLabel('Title', {exact: true}).fill('Untyped')

  await capture.click()
  await expect(form.getByLabel('Core Statement', {exact: true})).toBeFocused()
  await page.keyboard.type('Missing its type')
  await capture.click()

  await expect(form.getByRole('alert')).toHaveText('Choose an Idea Type.')
  await expect(
    form.getByRole('radio', {name: 'Software', exact: true})
  ).toBeFocused()
})

test('a Question that is too long takes the focus, also when "Add more" is closed', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: KETTLE_TITLE,
    coreStatement: KETTLE_STATEMENT
  })
  const more = getAddMore(form)
  await more.click()
  await form.getByRole('button', {name: 'Add a Question', exact: true}).click()
  const question = form.getByLabel('Question 1', {exact: true})
  await question.fill(LONG_KETTLE_QUESTION.repeat(2))
  await more.click()

  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(question).toBeFocused()
})

test('a person learns after a pause in typing that a Title is taken, and gets to that Idea without losing text', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  const form = await openCapture(page)
  const titleField = form.getByLabel('Title', {exact: true})
  await titleField.pressSequentially(title.toUpperCase())

  const taken = form.getByText('Another Idea already has this Title.', {
    exact: true
  })
  await expect(taken).toBeVisible()
  await expect(titleField).toBeFocused()
  await expect(titleField).toHaveAttribute('aria-invalid', 'false')
  await expect(page.locator('.cdk-live-announcer-element')).toHaveText(
    'Another Idea already has this Title.'
  )
  await expect(form).toHaveAccessibleDescription(
    'Needs another Title, Core Statement, Idea Type'
  )
  await form.getByRole('button', {name: 'Look at it', exact: true}).click()
  const holder = getOpenedIdea(page, title)
  await expect(
    holder.getByRole('heading', {name: title, exact: true})
  ).toBeFocused()
  await page.goBack()
  await expect(holder).toBeHidden()

  await expect(titleField).toHaveValue(title.toUpperCase())
  await fillCaptureForm(form, {
    title: title.toUpperCase(),
    coreStatement: `A second kettle ${run}`
  })
  await expect(titleField).toHaveAttribute('aria-invalid', 'true')
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(titleField).toBeFocused()
  await expect(taken).toBeVisible()
})

test('a Title that an Agent took meanwhile is explained at its field', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  // The form was opened before the other Idea was there.
  await page.route(IDEAS_ROUTE, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({json: []})
      : route.fallback()
  )
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: `A second kettle ${run}`})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    form.getByText('Another Idea already has this Title.', {exact: true})
  ).toBeVisible()
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await form.getByRole('button', {name: 'Look at it', exact: true}).click()
  await expect(
    getOpenedIdea(page, title).getByText(`${KETTLE_STATEMENT} ${run}`, {
      exact: true
    })
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(form.getByLabel('Core Statement', {exact: true})).toHaveValue(
    `A second kettle ${run}`
  )
})

test('a failed capture keeps everything typed and is tried again', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await page.route(IDEAS_ROUTE, (route) => route.abort())
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form.getByRole('alert')).toHaveText(
    'Alexandria didn’t answer, so the Idea may not be captured. Everything you typed is still here, and trying again never captures it twice.'
  )
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(title)
  await page.unroute(IDEAS_ROUTE)
  await form.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(form).toBeHidden()
  await expectCapturedIdea(page, title)
})

test('an Idea whose answer was lost is not captured twice', async ({page}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  let captures = 0
  await page.route(IDEAS_ROUTE, async (route) => {
    if (route.request().method() === 'POST') {
      captures++
      await route.fetch()
    }
    await route.abort()
  })
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(form.getByRole('alert')).toBeVisible()
  await page.unroute(IDEAS_ROUTE)
  await form.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(
    getMessage(page, `“${title}” is captured as a Spark`)
  ).toBeVisible()
  await expectCapturedIdea(page, title)
  expect(captures).toBe(1)
})

test('the text of an open form outlives a session that ended', async ({
  page,
  context
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  // Every answer to a logged-in request sets the session cookie again.
  await page.waitForLoadState('networkidle')
  await context.clearCookies()
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(page.getByRole('status')).toHaveText(
    'You were logged out. Log in again to go back to where you were.'
  )
  await logInThroughFake(page)
  await expect(form.getByRole('alert')).toHaveText(
    'The Idea was not captured, because you are logged out. Everything you typed is still here.'
  )
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(title)
  await form
    .getByRole('button', {name: 'Log in and capture', exact: true})
    .click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/problems')
  await expect(
    getMessage(page, `“${title}” is captured as a Spark`)
  ).toBeVisible()
})

test('the Idea Type and the Scale stay as they are while the Idea is captured', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: `${KETTLE_TITLE} ${randomSuffix()}`,
    coreStatement: KETTLE_STATEMENT
  })
  await getAddMore(form).click()
  await page.route(IDEAS_ROUTE, () => undefined)
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    form.getByRole('button', {name: 'Capturing …', exact: true})
  ).toBeVisible()

  await form.getByRole('radio', {name: 'Business', exact: true}).click()
  const large = form.getByRole('button', {
    name: 'Large More people, money or time',
    exact: true
  })
  await large.click()

  await expect(
    form.getByRole('radio', {name: 'Software', exact: true})
  ).toBeChecked()
  await expect(large).toHaveAttribute('aria-pressed', 'false')
})

test('a form closed while it saves says so, and then how it went', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  const saveAllowed = Promise.withResolvers<undefined>()
  await page.route(IDEAS_ROUTE, async (route) => {
    if (route.request().method() === 'POST') await saveAllowed.promise
    await route.continue()
  })
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    form.getByRole('button', {name: 'Capturing …', exact: true})
  ).toBeFocused()
  await form.getByRole('button', {name: 'Close', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(getMessage(page, `Still capturing “${title}” …`)).toBeVisible()
  // The answer comes while another form lies over the message.
  await openCapture(page)
  const answered = page.waitForResponse(
    (response) => response.request().method() === 'POST'
  )
  saveAllowed.resolve(undefined)
  await answered
  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
  await expect(
    getMessage(page, `“${title}” is captured as a Spark`)
  ).toBeVisible()
  await expectCapturedIdea(page, title)
})

test('on the phone a person captures an Idea with "Capture" above the on-screen keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await page.setViewportSize(PHONE)
  // Safari lays its keyboard over the page: only the visual viewport shrinks,
  // and it moves down to the field with the focus.
  await page.addInitScript(({width, height}) => {
    const viewport = Object.assign(new EventTarget(), {
      width,
      height,
      offsetTop: 0,
      scale: 1
    })
    Object.defineProperty(window, 'visualViewport', {value: viewport})
  }, PHONE)
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  const capture = form.getByRole('button', {name: 'Capture', exact: true})
  const findBottom = async () => {
    const box = await capture.boundingBox()
    return (box?.y ?? Infinity) + (box?.height ?? 0)
  }
  expect(await findBottom()).toBeGreaterThan(PHONE.height - KEYBOARD_HEIGHT)

  await page.evaluate(
    ({height, offsetTop}) => {
      Object.assign(window.visualViewport ?? {}, {height, offsetTop})
      window.visualViewport?.dispatchEvent(new Event('resize'))
    },
    {height: PHONE.height - KEYBOARD_HEIGHT, offsetTop: 40}
  )

  await expect
    .poll(findBottom)
    .toBeLessThanOrEqual(PHONE.height - KEYBOARD_HEIGHT + 40)
  const heading = await form
    .getByRole('heading', {name: 'Capture an Idea', exact: true})
    .boundingBox()
  expect(heading?.y).toBeGreaterThanOrEqual(40)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await capture.click()
  await expect(form).toBeHidden()
  await expectCapturedIdea(page, title)
})

test('a person lists Questions and Assumptions one per entry from the keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const longQuestion = `${LONG_KETTLE_QUESTION} ${run}`
  const question = `${KETTLE_QUESTION} ${run}`
  const assumption = `${KETTLE_ASSUMPTION} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: idea})
  await getAddMore(form).click()

  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(longQuestion)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.press('Shift+Enter')
  await expect(page.getByLabel('Question 3', {exact: true})).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(page.getByLabel('Question 3', {exact: true})).toHaveCount(0)
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.type(question)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 3', {exact: true})).toBeFocused()

  await page
    .getByRole('button', {name: 'Add an Assumption', exact: true})
    .click()
  await expect(page.getByLabel('Assumption 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_ASSUMPTION)
  await page.keyboard.insertText(`\n${run}`)
  await expect(page.getByLabel('Assumption 1', {exact: true})).toHaveValue(
    assumption
  )
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expectCapturedIdea(page, title)
  await page.getByRole('link', {name: title, exact: true}).click()

  const questions = page.getByRole('list', {name: 'Questions', exact: true})
  await expect(questions.getByRole('listitem')).toHaveCount(2)
  await expect(questions.getByText(longQuestion, {exact: true})).toBeVisible()
  await expect(questions.getByText(question, {exact: true})).toBeVisible()
  await openRow(page, 'Assumptions')
  await expect(
    page
      .getByRole('list', {name: 'Assumptions', exact: true})
      .getByText(assumption, {exact: true})
  ).toBeVisible()
})

test('a person removes a listed Question with its remove button', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await getAddMore(form).click()
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_QUESTION)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.type(LONG_KETTLE_QUESTION)

  await page
    .getByRole('button', {name: 'Remove Question 2', exact: true})
    .click()

  await expect(page.getByLabel('Question 2', {exact: true})).toHaveCount(0)
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await expect(page.getByLabel('Question 1', {exact: true})).toHaveValue(
    KETTLE_QUESTION
  )
})

test('a person is told which Question is over the limit', async ({page}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await getAddMore(form).click()
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_QUESTION)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.insertText(LONG_KETTLE_QUESTION.repeat(2))
  await page.keyboard.press('Tab')

  await expect(page.getByLabel('Question 2', {exact: true})).toHaveAttribute(
    'aria-invalid',
    'true'
  )
  await expect(page.getByLabel('Question 1', {exact: true})).toHaveAttribute(
    'aria-invalid',
    'false'
  )
  await expect(
    page.getByText('Shorten it to 300 characters.', {
      exact: true
    })
  ).toBeVisible()
})
