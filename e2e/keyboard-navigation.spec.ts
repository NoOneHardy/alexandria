import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {chooseFromKeyboard} from './choose-from-keyboard.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

test('a person takes an Idea from the list through every stage and back to the list with the keyboard alone', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.goto('/problems')
  await page.getByLabel('Problem statement', {exact: true}).fill(problem)
  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()
  await expect(
    page.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  await page.goto('/')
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

  const problemToLink = page.getByRole('combobox', {
    name: 'Problem to link',
    exact: true
  })
  await tabUntilFocused(page, problemToLink)
  await chooseFromKeyboard(page, problemToLink, problem)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Link Problem', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Explored', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Explored')).toBeFocused()

  const scale = page.getByRole('combobox', {name: 'Scale', exact: true})
  await tabUntilFocused(page, scale)
  await chooseFromKeyboard(page, scale, 'Small')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Set Scale', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Scale: Small', {exact: true})).toBeVisible()
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Move to Shaped', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(getCurrentStage('Shaped')).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('textbox', {name: 'First Step', exact: true})
  )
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
    page.getByRole('button', {name: 'Shelve', exact: true})
  )
  await page.keyboard.press('Enter')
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
  await expect(getCurrentStage('Graduated')).toBeFocused()
  const brief = page.getByRole('region', {name: 'Hand-off Brief', exact: true})
  await tabUntilFocused(
    page,
    brief.getByRole('button', {name: 'Copy as Markdown', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    brief.getByText('The Hand-off Brief is copied as Markdown.', {exact: true})
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    `# ${title}
`
  )

  const deleteIdea = page.getByRole('button', {
    name: 'Delete Idea',
    exact: true
  })
  await tabUntilFocused(page, deleteIdea)
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('dialog', {name: 'Delete this Idea?', exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(deleteIdea).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('link', {name: 'All Ideas', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: 'Ideas', exact: true})
  ).toBeVisible()
  await tabUntilFocused(page, searchBox)
  await page.keyboard.type(title)
  await tabUntilFocused(
    page,
    page
      .getByRole('list', {name: 'Graduated', exact: true})
      .getByRole('link', {name: title, exact: true})
  )
})
