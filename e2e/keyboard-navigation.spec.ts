import {getIdeaList} from './get-idea-list.ts'
import {getWayBack} from './get-way-back.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'
import {getScaleChoice} from './get-scale-choice.ts'

test('a person takes an Idea from the list through every stage and back to the list with the keyboard alone', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.goto('/problems')
  await addProblem(page, problem)
  await expect(
    page.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  await page.goto('/ideas')
  const searchBox = page.getByRole('searchbox', {
    name: 'Search Ideas',
    exact: true
  })
  const getCurrentStage = (stage: string) =>
    page.getByText(`Current stage: ${stage}`, {exact: true})

  await tabUntilFocused(page, searchBox)
  await page.keyboard.type(title)
  await tabUntilFocused(
    page,
    page.getByRole('link', {name: title, exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()

  const problems = page.getByRole('region', {name: 'Problems', exact: true})
  const linkProblem = problems.getByRole('button', {
    name: 'Link a Problem',
    exact: true
  })
  await tabUntilFocused(page, linkProblem)
  await page.keyboard.press('Enter')
  await expect(
    problems.getByRole('searchbox', {
      name: 'Which Problem does it address?',
      exact: true
    })
  ).toBeFocused()
  await page.keyboard.type(problem)
  // A Tab before the search shows its result focuses a Problem that is about
  // to vanish.
  await expect(
    problems
      .getByRole('list', {name: 'Problems to link', exact: true})
      .getByRole('button')
  ).toHaveCount(1)
  await page.keyboard.press('Tab')
  await expect(
    problems
      .getByRole('button')
      .filter({has: page.getByText(problem, {exact: true})})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(linkProblem).toBeFocused()
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Explored', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Explored')).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Choose the Scale', exact: true})
  )
  await page.keyboard.press('Enter')
  const small = getScaleChoice(page, 'Small')
  await expect(small).toBeFocused()
  await page.keyboard.press('Space')
  await expect(small).toHaveAttribute('aria-pressed', 'true')
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Shaped', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Shaped')).toBeFocused()

  await page.keyboard.press('Control+z')
  await expect(getCurrentStage('Explored')).toBeFocused()
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Shaped', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Shaped')).toBeFocused()

  await tabUntilFocused(
    page,
    page
      .getByRole('list', {name: 'Needed for Ready', exact: true})
      .getByRole('button', {name: 'Write the First Step', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('textbox', {name: 'First Step', exact: true})
  ).toBeFocused()
  await page.keyboard.type(KETTLE_FIRST_STEP)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Save First Step', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Ready', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Ready')).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move back or shelve', exact: true})
  )
  await page.keyboard.press('Enter')
  await page
    .getByRole('menuitem', {
      name: 'Shelve Park it. You can revive it any time.',
      exact: true
    })
    .press('Enter')
  await expect(getCurrentStage('Shelved')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Revive to Ready', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Ready')).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
  )
  await page.keyboard.type(KETTLE_REPOSITORY_LINK)
  await page.keyboard.press('Enter')
  const confirmation = page.getByRole('dialog', {
    name: `Graduate “${title}”?`,
    exact: true
  })
  await expect(confirmation).toBeVisible()
  await tabUntilFocused(
    page,
    confirmation.getByRole('button', {name: 'Graduate for good', exact: true})
  )
  // It ignores presses in the first half second.
  await expect(async () => {
    await page.keyboard.press('Enter')
    await expect(confirmation).toBeHidden({timeout: 200})
  }).toPass()
  await expect(getCurrentStage('Graduated today')).toBeFocused()
  const brief = page.getByRole('region', {name: 'Hand-off Brief', exact: true})
  await tabUntilFocused(
    page,
    brief.getByRole('button', {name: 'Copy as Markdown', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    brief.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    `# Tea\\-minded kettle ${run}
`
  )

  const more = page.getByRole('button', {
    name: 'More for this Idea',
    exact: true
  })
  await tabUntilFocused(page, more, {backwards: true})
  await page.keyboard.press('Enter')
  await page
    .getByRole('menuitem', {name: 'Delete …', exact: true})
    .press('Enter')
  await expect(
    page.getByRole('dialog', {name: `Delete “${title}”?`, exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(more).toBeFocused()

  await tabUntilFocused(page, getWayBack(page), {backwards: true})
  await page.keyboard.press('Enter')
  await expect(getIdeaList(page)).toBeVisible()
  await tabUntilFocused(page, searchBox)
  await page.keyboard.type(title)
  await tabUntilFocused(
    page,
    page
      .getByRole('list', {name: 'All groups', exact: true})
      .getByRole('link', {name: title, exact: true})
  )
})
