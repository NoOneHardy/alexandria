import {expect, type Page, test} from '@playwright/test'
import {addNote} from './add-note.ts'
import {askQuestion} from './ask-question.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {openHistory} from './open-history.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {serveLongHistory} from './serve-long-history.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

async function measurePageHeight(page: Page): Promise<number> {
  await expect(
    page.getByRole('button', {name: 'Notes', exact: true})
  ).toBeVisible()
  return page.evaluate(() => document.documentElement.scrollHeight)
}

test('a person reads every change in the History, newest first and without the Notes', async ({
  page
}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  await askQuestion(page, KETTLE_QUESTION)
  await addNote(page, `${KETTLE_NOTE} ${run}`)

  await expect(
    page.getByRole('button', {name: 'History 2 changes', exact: true})
  ).toBeVisible()
  const history = await openHistory(page)

  await expect(
    history.getByRole('heading', {level: 3, name: 'today', exact: true})
  ).toBeVisible()
  const changes = history.getByRole('listitem')
  await expect(changes).toHaveCount(2)
  await expect(changes.nth(0)).toContainText('Asked a Question')
  await expect(changes.nth(1)).toContainText('Captured the Idea')
  const statement = history.getByText(
    `Captured the Idea: ${KETTLE_STATEMENT} ${run}`,
    {exact: true}
  )
  await expect(statement).toBeHidden()
  await history.getByText('Captured the Idea', {exact: true}).click()
  await expect(statement).toBeVisible()
  await expect(changes.nth(1).locator('time')).toHaveAttribute(
    'datetime',
    /^\d{4}-\d{2}-\d{2}T/
  )
})

test('a person opens, reads and closes the History with the keyboard alone and is back at its button', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const opener = page.getByRole('button', {
    name: 'History 1 change',
    exact: true
  })
  const history = page.getByRole('dialog', {name: 'History', exact: true})
  const close = history.getByRole('button', {
    name: 'Close History',
    exact: true
  })

  await tabUntilFocused(page, opener)
  await page.keyboard.press('Enter')
  await expect(close).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    history.getByRole('region', {name: 'Changes, newest first', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(history.getByRole('listitem').locator('time')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(history).toBeHidden()
  await expect(opener).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(close).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(history).toBeHidden()
  await expect(opener).toBeFocused()
})

test('a long History leaves the page as short as a short one and is read 25 changes at a time', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await serveLongHistory(page, 5)
  await page.reload()
  const shortHeight = await measurePageHeight(page)
  await page.unrouteAll()
  await serveLongHistory(page, 200)
  await page.reload()
  await expect(
    page.getByRole('button', {name: 'History 200 changes', exact: true})
  ).toBeVisible()
  expect(await measurePageHeight(page)).toBe(shortHeight)

  const history = await openHistory(page)
  const changes = history.getByRole('listitem')
  await expect(changes).toHaveCount(25)
  await history
    .getByRole('button', {name: 'Show 25 older changes', exact: true})
    .click()
  await expect(changes).toHaveCount(50)
  await expect(changes.nth(25)).toBeFocused()

  await history.getByRole('radio', {name: 'People', exact: true}).click()
  await expect(changes).toHaveCount(25)
  await expect(history.getByText('E2E Agent', {exact: true})).toHaveCount(0)
  await history.getByRole('radio', {name: 'Agents', exact: true}).click()
  await expect(changes).toHaveCount(25)
  await expect(history.getByText('E2E Agent', {exact: true})).toHaveCount(25)
})

test('a change without a date is shown without one, on a narrow phone too', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 700})
  await openNewIdea(page, randomSuffix())
  await serveLongHistory(page, 5)
  await page.reload()

  const history = await openHistory(page)

  await expect(history.getByRole('heading', {level: 3})).toHaveText([
    'Jan 4, 2025',
    'Jan 3, 2025',
    'Jan 2, 2025',
    'Jan 1, 2025',
    'Without a date'
  ])
  await history.getByText('Captured the Idea', {exact: true}).click()
  const captured = history.getByRole('listitem').last()
  await expect(
    captured.getByText('Ada Lovelace', {exact: true}).last()
  ).toBeVisible()
  await expect(captured.locator('time')).toHaveCount(0)
  await expectNoSidewaysScroll(page)
})
