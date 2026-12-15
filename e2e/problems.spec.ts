import {expect, test} from '@playwright/test'
import {addProblem} from './add-problem.ts'
import {expectNoAxeViolations} from './expect-no-axe-violations.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person links an Idea to a Problem, unlinks it and then deletes the Problem', async ({
  page
}) => {
  const run = randomSuffix()
  const problemTitle = `${KETTLE_PROBLEM_TITLE} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)

  await page.getByLabel('Title', {exact: true}).fill(title)

  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await addProblem(page, problemTitle)
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByRole('list', {name: 'Problems', exact: true}).getByRole('link')
  ).toHaveText([problemTitle])

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()
  await page
    .getByRole('combobox', {name: 'Problem to link', exact: true})
    .click()
  await page.getByRole('option', {name: problemTitle, exact: true}).click()
  await page.getByRole('button', {name: 'Link Problem', exact: true}).click()
  const linkedProblems = page.getByRole('list', {name: 'Problems', exact: true})
  await expect(
    linkedProblems.getByRole('link', {name: problemTitle, exact: true})
  ).toBeVisible()

  await linkedProblems
    .getByRole('link', {name: problemTitle, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: problemTitle, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Linked Ideas', exact: true})
      .getByRole('link')
  ).toHaveText([title])
  await expect(
    page.getByText('Unlink every Idea before deleting this Problem.', {
      exact: true
    })
  ).toBeVisible()

  await page.getByRole('link', {name: title, exact: true}).click()
  await page
    .getByRole('button', {name: `Unlink ${problemTitle}`, exact: true})
    .click()
  await expect(
    page.getByText('No Problem is linked yet.', {exact: true})
  ).toBeVisible()

  await page.goBack()
  await page.reload()
  await page.getByRole('button', {name: 'Delete Problem', exact: true}).click()
  await page
    .getByRole('dialog', {name: 'Delete this Problem?', exact: true})
    .getByRole('button', {name: 'Delete', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: 'Problems', exact: true})
  ).toBeVisible()
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByText('No Problem matches the search.', {exact: true})
  ).toBeVisible()
})

test('a person sees the Title as the heading of a Problem, with its statement underneath, and renames it', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const statement = `${KETTLE_PROBLEM} ${run}`
  const renamed = `Lukewarm tea ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await page.goto('/problems')
  await addProblem(page, title, statement)
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByRole('list', {name: 'Problems', exact: true}).getByRole('link')
  ).toHaveText([title])

  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await expect(page.getByText(statement, {exact: true})).toBeVisible()

  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(renamed)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
  await page.getByRole('link', {name: 'All Problems', exact: true}).click()
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByRole('list', {name: 'Problems', exact: true}).getByRole('link')
  ).toHaveText([renamed])
})

test('a person is told when another Problem already has the Title', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_PROBLEM_TITLE} ${run}`
  const other = `Loud kitchen ${run}`
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/login')
  await logInThroughFake(page)
  await page.goto('/problems')
  await addProblem(page, title)
  await expect(page.getByRole('link', {name: title, exact: true})).toBeVisible()

  await addProblem(page, title.toUpperCase())
  await expect(
    page.getByText('Another Problem already has this Title.', {exact: true})
  ).toBeVisible()
  await expect(page.getByLabel('Title', {exact: true})).toHaveValue(
    title.toUpperCase()
  )
  await expect(
    page.getByRole('button', {name: 'Add Problem', exact: true})
  ).toBeEnabled()
  await expectNoAxeViolations(page)

  await addProblem(page, other)
  await page.getByRole('link', {name: other, exact: true}).click()
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(title)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByText('Another Problem already has this Title.', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {level: 1, name: other, exact: true})
  ).toBeVisible()
  await expectNoAxeViolations(page)
})

test('a person sees how much of the Problem Title they used and is told when it is blank or too long', async ({
  page
}) => {
  await page.goto('/login')
  await logInThroughFake(page)
  await page.goto('/problems')

  await page.getByLabel('Title', {exact: true}).fill(KETTLE_PROBLEM_TITLE)
  await expect(
    page.getByText(`${String(KETTLE_PROBLEM_TITLE.length)} / 60`, {
      exact: true
    })
  ).toBeVisible()

  await page.getByLabel('Title', {exact: true}).fill('   ')
  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()
  await expect(
    page.getByText('Name the Problem in a few words.', {exact: true})
  ).toBeVisible()

  await page.getByLabel('Title', {exact: true}).fill('x'.repeat(61))
  await expect(
    page.getByText('Keep it to 60 characters or fewer.', {exact: true})
  ).toBeVisible()
})
