import {getWayBack} from './get-way-back.ts'
import {linkProblem} from './link-problem.ts'
import {openRow} from './open-row.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {unlinkProblem} from './unlink-problem.ts'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseFromProblemMenu} from './choose-from-problem-menu.ts'
import {expectListedProblems} from './expect-listed-problems.ts'
import {expectNoAxeViolations} from './expect-no-axe-violations.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getMessage} from './get-message.ts'
import {getShownProblem} from './get-shown-problem.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'

const PHONE = {width: 360, height: 640}
const NARROWEST_PHONE = {width: 320, height: 640}
const EMPTY_STREET = 'No Ideas yet. The first one starts this street.'

test('a person links an Idea to a Problem, goes from its street to the Idea and back, unlinks it and then deletes the Problem', async ({
  page
}) => {
  const run = randomSuffix()
  const problemTitle = `${KETTLE_PROBLEM_TITLE} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: problemTitle
  })

  const problems = await openRow(page, 'Problems')
  await problems
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problemTitle, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: problemTitle, exact: true})
  ).toBeVisible()
  const street = page.getByRole('list', {name: '1 Idea', exact: true})
  await expect(street.getByRole('link')).toHaveAccessibleName(title)
  await expect(street.getByRole('link')).toHaveAccessibleDescription(
    'Software, Explored'
  )

  await chooseFromProblemMenu(page, 'Delete …')
  const refusal = page.getByRole('dialog', {
    name: `“${problemTitle}” can’t be deleted yet`,
    exact: true
  })
  await expect(
    refusal.getByText(
      'An Idea is still linked to it. Unlink it on its page first.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    refusal.getByRole('list', {name: 'Linked Ideas', exact: true})
  ).toContainText(title)
  await expect(refusal.getByRole('button')).toHaveText([
    'Close',
    'Review this Idea'
  ])
  await refusal.getByRole('button', {name: 'Close', exact: true}).click()
  await expect(
    page.getByRole('button', {name: 'More for this Problem', exact: true})
  ).toBeFocused()

  await chooseFromProblemMenu(page, 'Delete …')
  await refusal
    .getByRole('button', {name: 'Review this Idea', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Link a Problem', exact: true})
  ).toBeVisible()
  await page
    .getByRole('link', {
      name: `Back to the Problem: ${problemTitle}`,
      exact: true
    })
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: problemTitle, exact: true})
  ).toBeVisible()

  await street.getByRole('link', {name: title, exact: true}).click()
  await openRow(page, 'Problems')
  await unlinkProblem(page, problemTitle)
  await expect(getMessage(page, 'Problem unlinked')).toBeVisible()
  await expect(getWayBack(page)).toBeVisible()

  await page.goBack()
  await page.reload()
  await expect(page.getByText(EMPTY_STREET, {exact: true})).toBeVisible()
  await chooseFromProblemMenu(page, 'Delete …')
  await page
    .getByRole('dialog', {name: `Delete “${problemTitle}”?`, exact: true})
    .getByRole('button', {name: 'Delete for good', exact: true})
    .click()
  await expect(page).toHaveURL('/problems')
  await expect(getMessage(page, `“${problemTitle}” is deleted`)).toBeVisible()
  await expect(
    page.getByRole('link', {name: problemTitle, exact: true})
  ).toHaveCount(0)
})

test('a person adds a Problem, sees it beside the list, opens it, renames it and rewrites its statement', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const statement = `${KETTLE_PROBLEM} ${run}`
  const renamed = `Lukewarm tea ${run}`
  const rewritten = `Tea is lukewarm at best ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')

  await addProblem(page, title, statement)
  const shown = getShownProblem(page, title)
  await expect(
    shown.getByRole('heading', {level: 2, name: title, exact: true})
  ).toBeVisible()
  await expect(shown.getByText(statement, {exact: true})).toBeVisible()
  await expect(shown.getByText(EMPTY_STREET, {exact: true})).toBeVisible()
  const row = page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: title, exact: true})
  await expect(row).toHaveAttribute('aria-current', 'true')
  await expect(row).toHaveAccessibleDescription('No Ideas yet')

  await row.click()
  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeFocused()
  await page
    .getByRole('button', {name: 'Back to the list', exact: true})
    .press('Enter')
  await expect(row).toBeFocused()

  const more = page.getByRole('button', {
    name: 'More for this Problem',
    exact: true
  })
  await chooseFromProblemMenu(page, 'Rename')
  const titleField = page.getByRole('textbox', {name: 'Title', exact: true})
  await expect(titleField).toBeFocused()
  await titleField.fill(renamed)
  await titleField.press('Escape')
  await expect(titleField).toBeHidden()
  await expect(more).toBeFocused()
  await chooseFromProblemMenu(page, 'Rename')
  await expect(titleField).toHaveValue(renamed)
  await expect(
    page.getByText('This is what you wrote earlier.', {exact: true})
  ).toBeVisible()
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  const heading = page.getByRole('heading', {level: 1})
  await expect(heading).toHaveText(renamed)
  await expect(getMessage(page, 'Title changed')).toBeVisible()
  await expect(more).toBeFocused()
  await page.keyboard.press('Control+z')
  await expect(getMessage(page, 'Undone')).toBeVisible()
  await expect(heading).toHaveText(title)
  await chooseFromProblemMenu(page, 'Rename')
  await titleField.fill(renamed)
  await titleField.press('Enter')
  await expect(heading).toHaveText(renamed)
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expectListedProblems(page, [renamed])

  await chooseFromProblemMenu(page, 'Rewrite the statement')
  const statementField = page.getByLabel('Statement', {exact: true})
  await expect(statementField).toHaveValue(statement)
  await statementField.fill(rewritten)
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
  await expect(
    getShownProblem(page, renamed).getByText(rewritten, {exact: true})
  ).toBeVisible()
  await expect(statementField).toBeHidden()
  await page.getByRole('button', {name: 'Undo', exact: true}).click()
  await expect(
    getShownProblem(page, renamed).getByText(statement, {exact: true})
  ).toBeVisible()
  await expect(heading).toBeFocused()

  const search = page.getByLabel('Search Problems', {exact: true})
  await search.fill(`nothing like this ${run}`)
  await expect(
    page.getByRole('button', {name: 'Clear search', exact: true})
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'Back to the list', exact: true})
    .press('Enter')
  await expect(search).toBeFocused()
})

test('a person finds Problems by words in any order and without accents, in both groups, and is led to matches outside the group', async ({
  page
}) => {
  const run = randomSuffix()
  const linked = `${KETTLE_PROBLEM_TITLE} ${run}`
  const unlinked = `Café queues ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: linked
  })
  await page.goto('/problems')
  await addProblem(page, unlinked, 'The line at the café is too long')
  const search = page.getByLabel('Search Problems', {exact: true})
  const groups = page.getByRole('group', {
    name: 'Groups of Problems',
    exact: true
  })

  await search.fill(run)
  await expectListedProblems(page, [unlinked, linked])
  await expect(getShownProblem(page, unlinked)).toBeVisible()
  await expect(groups.getByRole('button')).toHaveText([
    'All Problems 2',
    'No Ideas yet 1'
  ])

  await search.fill(`${run} long cafe`)
  await expectListedProblems(page, [unlinked])
  await expect(page.getByText('1 found', {exact: true})).toBeVisible()

  await groups
    .getByRole('button', {name: 'No Ideas yet 1', exact: true})
    .click()
  await expectListedProblems(page, [unlinked])
  await search.fill(`drinks ${run}`)
  await expect(
    page.getByText(`No Problem without Ideas matches “drinks ${run}”.`, {
      exact: true
    })
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'Show the match in All Problems', exact: true})
    .click()
  await expectListedProblems(page, [linked])
  await expect(
    groups.getByRole('button', {name: 'All Problems 1', exact: true})
  ).toHaveAttribute('aria-pressed', 'true')

  const missing = `Squeaky door ${run}`
  await search.fill(missing)
  await expect(
    page.getByText(`No Problem matches “${missing}”.`, {exact: true})
  ).toBeVisible()
  await page
    .getByRole('button', {name: `Add “${missing}”`, exact: true})
    .click()
  const form = page.getByRole('dialog', {name: 'Add a Problem', exact: true})
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(missing)
  await form.getByRole('button', {name: 'Cancel', exact: true}).click()
  await search.fill(`${unlinked} again`)
  await page
    .getByRole('main')
    .getByRole('link', {name: unlinked, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: unlinked, exact: true})
  ).toBeFocused()
  await page.getByRole('button', {name: 'Clear search', exact: true}).click()
  await expect(search).toHaveValue('')
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: linked, exact: true})
  ).toBeVisible()
})

test('a person sees that merged originals don’t count as Ideas of a Problem, and one line names them', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const kettle = `${KETTLE_TITLE} ${run}`
  const teapot = `Self-warming teapot ${run}`
  const merged = `Warm tea set ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: kettle,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })
  await page.goto('/ideas')
  await captureIdea(page, teapot, `${KETTLE_STATEMENT} ${run}`)
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })

  await page.goto('/problems')
  const row = page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
  await expect(row).toHaveAccessibleDescription('1 Idea')
  await row.click()
  const shown = getShownProblem(page, problem)
  await expect(
    shown.getByRole('list', {name: '1 Idea', exact: true}).getByRole('link')
  ).toHaveAccessibleName(merged)
  await expect(
    shown.getByText(`Also linked: ${kettle}, merged into “${merged}”`, {
      exact: true
    })
  ).toBeVisible()

  await shown.getByRole('link', {name: merged, exact: true}).click()
  await openRow(page, 'Problems')
  await unlinkProblem(page, problem)
  await page.goBack()
  await page.reload()
  await expect(
    shown.getByText('Only merged Ideas are linked.', {exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problem, exact: true})
  ).toHaveAccessibleDescription('Only merged Ideas')
})

test('on the phone a person opens a Problem on a page of its own and goes back to the list, and nothing scrolls sideways', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  await page.setViewportSize(PHONE)
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, title)
  const search = page.getByLabel('Search Problems', {exact: true})
  await search.fill(run)
  await expectListedProblems(page, [title])
  await expect(getShownProblem(page, title)).toBeHidden()

  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', {name: 'Add a Problem', exact: true}).click()
  await expect(
    page.getByRole('dialog', {name: 'Add a Problem', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', {name: 'Cancel', exact: true}).click()
  await page.setViewportSize(PHONE)

  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeFocused()
  await expect(search).toBeHidden()
  await chooseFromProblemMenu(page, 'Rename')
  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)
  await page.setViewportSize(PHONE)

  await page
    .getByRole('main')
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await expect(page).toHaveURL('/problems')
  await expect(search).toHaveValue(run)
  await expectListedProblems(page, [title])
})

test('a long word in an Idea’s Title stays in its place on the street, on the desktop and on a 320 px wide phone', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const longTitle = `Gebrauchsanweisungssammelstelle für Haushalt ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: longTitle,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })
  await page.goto('/ideas')
  await captureIdea(
    page,
    `${KETTLE_TITLE} ${run}`,
    `${KETTLE_STATEMENT} ${run}`
  )
  await page
    .getByRole('link', {name: `${KETTLE_TITLE} ${run}`, exact: true})
    .click()
  await linkProblem(page, problem)
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
    .click()
  const title = page
    .getByRole('list', {name: '2 Ideas', exact: true})
    .getByRole('link', {name: longTitle, exact: true})
  const expectTitleInsideItsPlace = async (): Promise<void> => {
    await expect(title).toBeVisible()
    await expect
      .poll(() =>
        title.evaluate((link) => {
          const place = link.closest('li')?.getBoundingClientRect()
          const text = link.getBoundingClientRect()
          return (
            place !== undefined &&
            text.left >= place.left &&
            text.right <= place.right
          )
        })
      )
      .toBe(true)
  }

  await expectTitleInsideItsPlace()

  await page.setViewportSize(NARROWEST_PHONE)
  await expectTitleInsideItsPlace()
  await expectNoSidewaysScroll(page)
})

test('a person who renames a Problem is told that another one already has the Title', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const other = `Loud kitchen ${run}`
  await page.emulateMedia({reducedMotion: 'reduce'})
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, title)
  const rows = page.getByRole('list', {name: 'Problems', exact: true})
  await expect(rows.getByRole('link', {name: title, exact: true})).toBeVisible()

  await addProblem(page, other)
  await rows.getByRole('link', {name: other, exact: true}).click()
  await chooseFromProblemMenu(page, 'Rename')
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(title)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByText('Another Problem already has this Title.', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('textbox', {name: 'Title', exact: true})
  ).toHaveValue(title)
  await expectNoAxeViolations(page)

  await expect(
    page.getByRole('textbox', {name: 'Title', exact: true})
  ).toBeFocused()
  await page.getByRole('link', {name: 'Open it', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
})

test('a person is told that an Agent changed the Problem meanwhile, and saves their own text on the new version', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const renamed = `Lukewarm tea ${run}`
  const rewritten = `Tea is lukewarm at best ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, title)
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: title, exact: true})
    .click()
  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await chooseFromProblemMenu(page, 'Rewrite the statement')
  const statement = page.getByLabel('Statement', {exact: true})
  await statement.fill(rewritten)

  const renaming = await page.request.put(
    `/api${new URL(page.url()).pathname}/title`,
    {data: {title: renamed, version: 1}}
  )
  expect(renaming.ok()).toBe(true)
  const rewrite = page.getByRole('button', {name: 'Rewrite', exact: true})
  await rewrite.click()
  await expect(page.getByRole('alert')).toContainText(
    `This Problem was renamed to “${renamed}” while you had it open, so your change was not saved. What you wrote is still here.`
  )
  await page
    .getByRole('button', {name: 'Load the new version', exact: true})
    .click()

  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
  await expect(getMessage(page, 'The Problem is up to date')).toBeVisible()
  await expect(statement).toHaveValue(rewritten)
  await expect(statement).toBeFocused()
  await rewrite.click()
  await expect(
    getShownProblem(page, renamed).getByText(rewritten, {exact: true})
  ).toBeVisible()
})

test('a person is told when the Problems are not loaded, still adds one, tries again, and is led back from a Problem that is gone', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const addedMeanwhile = `Loud kitchen ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, title)
  await expect(getShownProblem(page, title)).toBeVisible()

  await page.route('**/api/problems', (route) =>
    route.request().method() === 'GET' ? route.abort() : route.continue()
  )
  await page.reload()
  const notLoaded = page.getByRole('heading', {
    level: 1,
    name: 'The Problems could not be loaded',
    exact: true
  })
  await expect(notLoaded).toBeVisible()
  await addProblem(page, addedMeanwhile)
  await expect(notLoaded).toBeVisible()

  await page.unroute('**/api/problems')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()
  const rows = page.getByRole('list', {name: 'Problems', exact: true})
  await expect(rows.getByRole('link', {name: title, exact: true})).toBeVisible()
  await expect(
    rows.getByRole('link', {name: addedMeanwhile, exact: true})
  ).toBeVisible()

  await page.goto('/problems/no-such-problem')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'This Problem is gone',
      exact: true
    })
  ).toBeVisible()
  await page
    .getByRole('link', {name: 'Back to the Problems', exact: true})
    .click()
  await expect(page).toHaveURL('/problems')
  await expect(
    page.getByRole('heading', {level: 1, name: 'Problems', exact: true})
  ).toBeFocused()
})

test('a person without Problems reads what a Problem is and adds the first one', async ({
  page
}) => {
  const title = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  await page.route('**/api/problems', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({json: []})
      : route.continue()
  )
  await page.goto('/problems')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Add your first Problem',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText(
      'A Problem is a need, a frustration or something you noticed. Ideas can then address it, and an Idea needs one before it can be Explored.',
      {exact: true}
    )
  ).toBeVisible()

  await page.unroute('**/api/problems')
  await addProblem(page, title)

  await expect(getShownProblem(page, title)).toBeVisible()
})

test('a person captures an Idea for a Problem, is back on its street and captures another for it', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const first = `${KETTLE_TITLE} ${run}`
  const second = `Teapot ${run}`
  await logInAndOpenIdeas(page)
  await page.goto('/problems')
  await addProblem(page, problem)
  const shown = getShownProblem(page, problem)
  const captureForThis = shown.getByRole('button', {
    name: 'Capture an Idea for this',
    exact: true
  })
  await captureForThis.click()
  const form = page.getByRole('dialog', {
    name: 'Capture an Idea',
    exact: true
  })
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(form.getByText('For the Problem', {exact: true})).toBeVisible()
  await fillCaptureForm(form, {title: first, coreStatement: KETTLE_STATEMENT})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(captureForThis).toBeFocused()
  await expect(
    shown.getByRole('link', {name: first, exact: true})
  ).toBeVisible()
  await getMessage(page, `“${first}” is captured as a Spark`)
    .getByRole('button', {
      name: 'Capture another for this Problem',
      exact: true
    })
    .click()
  await fillCaptureForm(form, {title: second, coreStatement: KETTLE_STATEMENT})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    shown.getByRole('link', {name: second, exact: true})
  ).toBeVisible()

  // Taken off, the Problem leaves the form for good.
  await captureForThis.click()
  await form
    .getByRole('button', {
      name: `Don’t link the Problem ${problem}`,
      exact: true
    })
    .click()
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  await expect(form.getByText('For the Problem', {exact: true})).toBeHidden()
})

test('a person links an existing Idea from the Problem, takes it back and links it again', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const kettle = `${KETTLE_TITLE} ${run}`
  const teapot = `Self-warming teapot ${run}`
  const merged = `Warm tea set ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, teapot, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })
  await page.goto('/problems')
  await addProblem(page, problem, `${KETTLE_PROBLEM} ${run}`)
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
    .click()
  const shown = getShownProblem(page, problem)
  const opener = shown.getByRole('button', {
    name: 'Link an existing Idea',
    exact: true
  })
  await opener.click()
  const search = shown.getByRole('searchbox', {
    name: 'Which Idea addresses it?',
    exact: true
  })
  await expect(search).toBeFocused()
  const ideas = shown
    .getByRole('list', {name: 'Which Idea addresses it?', exact: true})
    .getByRole('button')
  await expect(ideas.first()).toContainText('Similar words')
  await search.press('Escape')
  await expect(search).toBeHidden()
  await expect(opener).toBeFocused()

  await opener.click()
  await search.fill(run)
  await expect(ideas.filter({hasText: kettle})).toHaveAttribute(
    'aria-disabled',
    'true'
  )
  await expect(ideas.filter({hasText: kettle})).toContainText(
    `Merged into “${merged}”`
  )
  await ideas.filter({hasText: 'Similar words'}).click()
  await expect(getMessage(page, `“${merged}” is linked`)).toBeVisible()
  const street = shown.getByRole('list', {name: '1 Idea', exact: true})
  await expect(street.getByRole('link')).toHaveAccessibleName(merged)
  await expect(opener).toBeFocused()

  await page.getByRole('button', {name: 'Undo', exact: true}).click()
  await expect(shown.getByText(EMPTY_STREET, {exact: true})).toBeVisible()

  await opener.click()
  await search.fill(merged)
  await ideas.first().press('Enter')
  await expect(street).toBeVisible()
  await opener.click()
  await search.fill(merged)
  await expect(ideas.first()).toContainText('Already linked')
})

test('a person can’t delete a Problem whose Ideas were linked meanwhile, and reviews them in every group', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const kettle = `${KETTLE_TITLE} ${run}`
  const garden = `Tea garden ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, garden, `Tea grows at home ${run}`)
  await page.goto('/problems')
  await addProblem(page, problem)
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
    .click()
  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await chooseFromProblemMenu(page, 'Delete …')
  const deleteForGood = page.getByRole('button', {
    name: 'Delete for good',
    exact: true
  })
  await expect(deleteForGood).toBeVisible()

  const problemId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
  const ideas = (await (await page.request.get('/api/ideas')).json()) as {
    id: string
    title: string
    version: number
  }[]
  for (const {id, version} of ideas.filter(({title}) => title.endsWith(run))) {
    const linking = await page.request.put(
      `/api/ideas/${id}/problems/${problemId}`,
      {data: {version}}
    )
    expect(linking.ok()).toBe(true)
  }
  await deleteForGood.click()

  const dialog = page.getByRole('dialog', {
    name: `“${problem}” can’t be deleted yet`,
    exact: true
  })
  await expect(dialog.getByRole('alert')).toHaveText(
    'An Idea was linked just now. Nothing was deleted.'
  )
  await expect(dialog.getByRole('listitem')).toHaveCount(2)
  await expect(dialog.getByRole('heading')).toBeFocused()
  await expect(deleteForGood).toBeHidden()
  await dialog
    .getByRole('button', {name: 'Review these Ideas', exact: true})
    .click()

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: `Ideas for “${problem}”`,
      exact: true
    })
  ).toBeFocused()
  await expect(
    page.getByRole('list', {name: 'All groups', exact: true}).getByRole('link')
  ).toHaveCount(2)
  await page
    .getByRole('link', {name: 'Back to the Problem', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: problem, exact: true})
  ).toBeVisible()
})
