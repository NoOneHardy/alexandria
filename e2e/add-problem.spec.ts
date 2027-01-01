import {expect, type Locator, type Page} from '@playwright/test'
import {test} from './test.ts'
import {waitForDrawnFrame} from './wait-for-drawn-frame.ts'
import {addProblem} from './add-problem.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getMessage} from './get-message.ts'
import {getSimilarProblem} from './get-similar-problem.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInThroughFake} from './log-in.ts'
import {openAddProblem} from './open-add-problem.ts'
import {openNewIdea} from './open-new-idea.ts'
import {openRow} from './open-row.ts'
import {randomSuffix} from './random-suffix.ts'
import {getCaptureArrow} from './get-capture-arrow.ts'

const PROBLEMS_ROUTE = '**/api/problems'
const NARROWEST_PHONE = {width: 320, height: 640}
const LOW_PHONE = {width: 390, height: 360}

const getForm = (page: Page): Locator =>
  page.getByRole('dialog', {name: 'Add a Problem', exact: true})

const pressAdd = (form: Locator): Promise<void> =>
  form.getByRole('button', {name: 'Add Problem', exact: true}).click()

const fillForm = async (
  form: Locator,
  title: string,
  statement = KETTLE_PROBLEM
): Promise<void> => {
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Statement', {exact: true}).fill(statement)
}

test('a person adds a Problem over an Idea from the keyboard, adds another and opens it', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const second = `Loud kitchen ${run}`
  await openNewIdea(page, run)
  const ideaAddress = page.url()

  const arrow = getCaptureArrow(page)
  await arrow.press('Enter')
  await expect(
    page.getByRole('menuitem', {name: 'Capture an Idea', exact: true})
  ).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  const form = getForm(page)
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(page).toHaveURL(`${ideaAddress}(sheet:add-problem)`)
  await expect(form).toHaveAccessibleDescription('Needs Title, statement')
  await page.keyboard.type(title)
  await page.keyboard.press('Enter')
  await expect(form.getByLabel('Statement', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_PROBLEM)
  await expect(form).toHaveAccessibleDescription('Ready to add')
  await page.keyboard.press('Control+Enter')

  await expect(form).toBeHidden()
  await expect(page).toHaveURL(ideaAddress)
  await expect(arrow).toBeFocused()
  await getMessage(page, `“${title}” is added`)
    .getByRole('button', {name: 'Add another', exact: true})
    .click()
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue('')
  await fillForm(form, second)
  await pressAdd(form)
  await getMessage(page, `“${second}” is added`)
    .getByRole('button', {name: 'Open the Problem', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: second, exact: true})
  ).toBeFocused()
})

test('the menu beside "Capture" also captures an Idea', async ({page}) => {
  await logInAndOpenIdeas(page)
  await getCaptureArrow(page).click()
  await page
    .getByRole('menuitem', {name: 'Capture an Idea', exact: true})
    .click()

  await expect(
    page
      .getByRole('dialog', {name: 'Capture an Idea', exact: true})
      .getByLabel('Title', {exact: true})
  ).toBeFocused()
})

test('Cancel, Escape and Back close the form and discard its text, and a press beside it does nothing', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  for (const close of [
    () =>
      getForm(page).getByRole('button', {name: 'Cancel', exact: true}).click(),
    () => page.keyboard.press('Escape'),
    () => page.goBack()
  ]) {
    const form = await openAddProblem(page)
    const title = form.getByLabel('Title', {exact: true})
    await expect(title).toHaveValue('')
    await title.fill('Thrown away')
    await page.mouse.click(5, 300)
    await expect(title).toHaveValue('Thrown away')
    await close()
    await expect(form).toBeHidden()
    await expect(page).toHaveURL('/ideas')
    await expect(page.locator('alx-message')).toHaveText('')
  }
})

test('the form opens by its address, over the Problems', async ({page}) => {
  await page.goto('/add-problem')
  await logInThroughFake(page)
  const form = getForm(page)
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()

  await page.keyboard.press('Escape')

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/problems')
})

test('a person is told at each field what is missing or too long, with the focus on the first', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openAddProblem(page)
  const title = form.getByLabel('Title', {exact: true})
  await pressAdd(form)
  await expect(title).toBeFocused()
  await expect(
    form.getByText('Give the Problem a Title.', {exact: true})
  ).toBeVisible()
  await expect(
    form.getByText('Say in a sentence what the Problem is.', {exact: true})
  ).toBeVisible()

  await title.fill('x'.repeat(50))
  await expect(form.getByText('50 / 60', {exact: true})).toBeVisible()
  await title.fill('x'.repeat(61))
  await expect(
    form.getByText('Shorten it to 60 characters.', {exact: true})
  ).toBeVisible()
  await expect(form).toHaveAccessibleDescription(
    'Needs a shorter Title, statement'
  )
})

test('a person reads a similar Problem with its Ideas over the form, goes back without losing text, and opens it instead', async ({
  page
}) => {
  const run = randomSuffix()
  const similar = `Leaking ${run}umbrella`
  const idea = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: idea,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: similar
  })
  await page.goto('/ideas')
  const form = await openAddProblem(page)
  await fillForm(form, `${run}umbrella`, `${run}drips`)
  await expect(
    form.getByRole('status').getByText('1 similar Problem', {exact: true})
  ).toBeAttached()

  await getSimilarProblem(form, similar).click()
  const opened = page.getByRole('dialog', {name: similar, exact: true})
  await expect(
    opened.getByRole('heading', {level: 2, name: similar, exact: true})
  ).toBeFocused()
  await expect(opened.getByText(KETTLE_PROBLEM, {exact: true})).toBeVisible()
  await expect(
    opened.getByRole('heading', {name: '1 Idea', exact: true})
  ).toBeVisible()
  await expect(opened.getByText(idea, {exact: true})).toBeVisible()
  await opened
    .getByRole('button', {name: 'Back to your Problem', exact: true})
    .click()
  await expect(opened).toBeHidden()
  await expect(getSimilarProblem(form, similar)).toBeFocused()
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(
    `${run}umbrella`
  )

  await getSimilarProblem(form, similar).click()
  await page.goBack()
  await expect(opened).toBeHidden()
  await expect(form).toBeVisible()
  await getSimilarProblem(form, similar).click()
  await opened
    .getByRole('button', {name: 'Open it instead', exact: true})
    .click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL(/\/problems\/[^/()]+$/)
  await expect(
    page.getByRole('heading', {level: 1, name: similar, exact: true})
  ).toBeFocused()
  await page.goBack()
  await expect(page).toHaveURL('/ideas')
  await expect(form).toBeHidden()
})

test('from the list of Problems a similar one is opened instead beside the list, with the focus on its Title', async ({
  page
}) => {
  const run = randomSuffix()
  const similar = `Leaking ${run}umbrella`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, similar)
  const form = await openAddProblem(page)
  await fillForm(form, `${run}umbrella`, `${run}drips`)
  await getSimilarProblem(form, similar).click()
  await page.getByRole('button', {name: 'Open it instead', exact: true}).click()

  await expect(
    page.getByRole('heading', {level: 1, name: similar, exact: true})
  ).toBeFocused()
})

test('on a low phone the header leads to the similar Problems that are out of sight', async ({
  page
}) => {
  const run = randomSuffix()
  const similar = `Leaking ${run}umbrella`
  await page.setViewportSize(LOW_PHONE)
  await logInAndOpenIdeas(page)
  await addProblem(page, similar)
  const form = await openAddProblem(page)
  await form.getByLabel('Title', {exact: true}).fill(`${run}umbrella`)

  await form.getByRole('button', {name: '1 similar', exact: true}).click()

  await expect(getSimilarProblem(form, similar)).toBeFocused()
  await expect(getSimilarProblem(form, similar)).toBeInViewport({ratio: 0.6})
  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)
})

test('a taken Title is explained when the field is left, with the way to the other Problem', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await addProblem(page, title)
  const form = await openAddProblem(page)
  const titleField = form.getByLabel('Title', {exact: true})
  await titleField.fill(title.toUpperCase())
  await titleField.press('Tab')
  await expect(form.getByRole('alert')).toHaveText(
    'Another Problem already has this Title.'
  )

  await form.getByRole('button', {name: 'Look at it', exact: true}).click()
  const opened = page.getByRole('dialog', {name: title, exact: true})
  await expect(opened.getByText('No Ideas yet.', {exact: true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(opened).toBeHidden()
  await expect(titleField).toHaveValue(title.toUpperCase())
  await form.getByLabel('Statement', {exact: true}).fill(KETTLE_PROBLEM)
  await pressAdd(form)
  await expect(titleField).toBeFocused()
  await expect(form).toBeVisible()
})

test('a Title that an Agent took meanwhile is explained at its field', async ({
  page
}) => {
  const title = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  const form = await openAddProblem(page)
  await fillForm(form, title, 'My own words')
  const taking = await page.request.post('/api/problems', {
    data: {title, statement: KETTLE_PROBLEM}
  })
  expect(taking.ok()).toBe(true)
  await pressAdd(form)

  await expect(form.getByRole('alert')).toHaveText(
    'Another Problem already has this Title.'
  )
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(form.getByLabel('Statement', {exact: true})).toHaveValue(
    'My own words'
  )
  await form.getByRole('button', {name: 'Look at it', exact: true}).click()
  await expect(
    page
      .getByRole('dialog', {name: title, exact: true})
      .getByText(KETTLE_PROBLEM, {exact: true})
  ).toBeVisible()
})

test('a press on "Add Problem" counts, although the similar Problems load in the meantime', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await addProblem(page, `Similar ${title}`)
  const loadAllowed = Promise.withResolvers<undefined>()
  await page.route(PROBLEMS_ROUTE, async (route) => {
    if (route.request().method() === 'GET') await loadAllowed.promise
    await route.continue()
  })
  const form = await openAddProblem(page)
  await fillForm(form, title)
  await form.getByRole('button', {name: 'Add Problem', exact: true}).hover()
  await page.mouse.down()
  const loaded = page.waitForResponse(PROBLEMS_ROUTE)
  loadAllowed.resolve(undefined)
  await (await loaded).finished()
  await waitForDrawnFrame(page)
  await page.mouse.up()

  await expect(getMessage(page, `“${title}” is added`)).toBeVisible()
})

test('a Problem whose answer was lost is not added twice', async ({page}) => {
  const title = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  const form = await openAddProblem(page)
  await fillForm(form, title)
  let additions = 0
  await page.route(PROBLEMS_ROUTE, async (route) => {
    if (route.request().method() === 'POST') {
      additions++
      await route.fetch()
    }
    await route.abort()
  })
  await pressAdd(form)
  await expect(form.getByRole('alert')).toHaveText(
    'Alexandria didn’t answer, so the Problem may not be added. Everything you typed is still here, and trying again never adds it twice.'
  )
  await page.unroute(PROBLEMS_ROUTE)
  await form.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(getMessage(page, `“${title}” is added`)).toBeVisible()
  expect(additions).toBe(1)
})

test('the text of an open form outlives a session that ended', async ({
  page,
  endSession
}) => {
  const title = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  const form = await openAddProblem(page)
  await fillForm(form, title)
  await endSession()
  await pressAdd(form)
  await logInThroughFake(page)

  await expect(form.getByRole('alert')).toHaveText(
    'The Problem was not added, because you are logged out. Everything you typed is still here.'
  )
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(title)
  await form.getByRole('button', {name: 'Log in and add', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/ideas')
  await expect(getMessage(page, `“${title}” is added`)).toBeVisible()
})

test('a form closed while it saves says so, and then how it went', async ({
  page
}) => {
  const title = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  const form = await openAddProblem(page)
  const saveAllowed = Promise.withResolvers<undefined>()
  await page.route(PROBLEMS_ROUTE, async (route) => {
    if (route.request().method() === 'POST') await saveAllowed.promise
    await route.continue()
  })
  await fillForm(form, title)
  await pressAdd(form)
  await expect(
    form.getByRole('button', {name: 'Adding …', exact: true})
  ).toBeFocused()
  await form.getByRole('button', {name: 'Close', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(getMessage(page, `Still adding “${title}” …`)).toBeVisible()
  saveAllowed.resolve(undefined)
  await expect(getMessage(page, `“${title}” is added`)).toBeVisible()
})

test('a Problem added over an Idea’s page can be linked there at once', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  await openNewIdea(page, run)
  const problems = await openRow(page, 'Problems')
  await addProblem(page, title)
  await problems
    .getByRole('button', {name: 'Link a Problem', exact: true})
    .click()
  await problems.getByRole('searchbox').fill(title)
  await problems
    .getByRole('button')
    .filter({has: page.getByText(title, {exact: true})})
    .click()

  await expect(
    problems.getByRole('link', {name: title, exact: true})
  ).toBeVisible()
})
