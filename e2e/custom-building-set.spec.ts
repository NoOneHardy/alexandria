import {openRow} from './open-row.ts'
import {expect, test} from '@playwright/test'
import {attachBuildingSet} from './attach-building-set.ts'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person sees that an Idea has a Custom Building Set, which Agent built it, and finds it in the history', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  const buildingSet = page.getByRole('region', {
    name: 'Custom Building Set',
    exact: true
  })
  const history = page.getByRole('list', {
    name: 'Notes and history',
    exact: true
  })
  await expect(
    buildingSet.getByText('This Idea has no Custom Building Set.', {
      exact: true
    })
  ).toBeVisible()

  await attachBuildingSet(page)

  await expect(
    buildingSet.getByText(
      'E2E Agent built a Custom Building Set for this Idea.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    history.getByText('Handed in a Custom Building Set', {exact: true})
  ).toBeVisible()

  await attachBuildingSet(page)

  await expect(
    history.getByText('Replaced the Custom Building Set', {exact: true})
  ).toBeVisible()
})

test('a merged original shows its Custom Building Set and leaves the section out without one', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const teapot = `Self-warming teapot ${run}`
  const merged = `Warm tea set ${run}`
  await logInAndOpenIdeas(page)
  for (const title of [kettle, teapot]) {
    await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  }
  await page.getByRole('link', {name: kettle, exact: true}).click()
  await attachBuildingSet(page)
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })
  const buildingSet = page.getByRole('region', {
    name: 'Custom Building Set',
    exact: true
  })
  const originals = page.getByRole('list', {name: 'Merged From', exact: true})

  await openRow(page, 'Links')
  await originals.getByRole('link', {name: kettle, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: kettle, exact: true})
  ).toBeVisible()
  await expect(
    buildingSet.getByText(
      'E2E Agent built a Custom Building Set for this Idea.',
      {exact: true}
    )
  ).toBeVisible()

  await page.goBack()
  await openRow(page, 'Links')
  await originals.getByRole('link', {name: teapot, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: teapot, exact: true})
  ).toBeVisible()
  await expect(buildingSet).toHaveCount(0)
})
