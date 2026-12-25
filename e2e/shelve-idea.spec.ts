import {getIdeaGroup} from './get-idea-group.ts'
import {expect, test} from '@playwright/test'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndCaptureIdeaForVillage} from './log-in-and-capture-idea-for-village.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'
import {getMessage} from './get-message.ts'
import {getStage} from './get-stage.ts'

test('a person shelves an Explored Idea, finds it among the Shelved and revives it to Explored', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })

  await chooseMoveBackOrShelve(
    page,
    'Shelve Park it. You can revive it any time.'
  )
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()
  await expect(
    getStage(page).getByRole('img', {
      name: 'Software, Shelved from Explored',
      exact: true
    })
  ).toBeVisible()
  const message = getMessage(page, 'Shelved')
  await message.getByRole('button', {name: 'Undo', exact: true}).click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('status').getByText('Undone', {exact: true})
  ).toBeVisible()
  await chooseMoveBackOrShelve(
    page,
    'Shelve Park it. You can revive it any time.'
  )
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await getIdeaGroup(page, 'Shelved').click()
  await expect(
    page
      .getByRole('list', {name: 'Shelved', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Shelved', exact: true})
      .getByRole('listitem')
      .filter({has: page.getByRole('link', {name: title, exact: true})})
      .getByRole('img', {name: 'Software, Shelved from Explored', exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Explored', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeHidden()

  await page
    .getByRole('list', {name: 'Shelved', exact: true})
    .getByRole('link', {name: title, exact: true})
    .click()
  await page
    .getByRole('button', {name: 'Revive to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Move back or shelve', exact: true})
  ).toBeVisible()
})

test('a person finds a Shelved Idea in the Village and opens it from its overgrown Building', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const ideaId = await logInAndCaptureIdeaForVillage(
    page,
    title,
    `${SECOND_KETTLE_STATEMENT} ${run}`
  )
  await page.getByRole('button', {name: 'Shelve', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()
  const building = await hoverVillageBuilding(page, ideaId)
  await expect(page.getByText(title, {exact: true})).toBeVisible()
  await expect(
    page.getByText('Software · Shelved from Spark', {exact: true})
  ).toBeVisible()
  await page.mouse.click(building.x, building.y)

  await expect(page).toHaveURL(`/ideas/${ideaId}`)
})

test('the focus moves to the new stage when an Idea is shelved and revived', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())

  await page.getByRole('button', {name: 'Shelve', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeFocused()

  await page.getByRole('button', {name: 'Revive to Spark', exact: true}).click()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeFocused()
})
