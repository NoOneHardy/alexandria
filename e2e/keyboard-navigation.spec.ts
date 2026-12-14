import {expect, test} from '@playwright/test'
import {chooseFromKeyboard} from './choose-from-keyboard.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

test('a person finds an Idea in the list, moves it through its stages and returns to the list with the keyboard alone', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM} ${run}`
  })
  await page.goto('/')
  const ideaLink = page.getByRole('link', {name: title, exact: true})

  await tabUntilFocused(
    page,
    page.getByRole('searchbox', {name: 'Search Ideas', exact: true})
  )
  await page.keyboard.type(title)
  await tabUntilFocused(page, ideaLink)
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()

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
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Shelve', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Revive to Shaped', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('link', {name: 'All Ideas', exact: true}),
    {backwards: true}
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: 'Ideas', exact: true})
  ).toBeVisible()
  await tabUntilFocused(
    page,
    page.getByRole('searchbox', {name: 'Search Ideas', exact: true})
  )
  await page.keyboard.type(title)
  await tabUntilFocused(page, ideaLink)
  await expect(
    page
      .getByRole('list', {name: 'Shaped', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeFocused()
})
