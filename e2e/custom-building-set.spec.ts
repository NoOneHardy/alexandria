import {getWayBack} from './get-way-back.ts'
import {expect, test} from '@playwright/test'
import {attachBuildingSet} from './attach-building-set.ts'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {expectInHistory} from './expect-in-history.ts'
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
  await expect(
    page.getByRole('button', {name: 'Links', exact: true})
  ).toBeVisible()
  await expect(buildingSet).toHaveCount(0)

  await attachBuildingSet(page)

  await expect(
    buildingSet.getByText(
      'E2E Agent built a Custom Building Set for this Idea.',
      {exact: true}
    )
  ).toBeVisible()
  await expectInHistory(page, 'Handed in a Custom Building Set')

  await attachBuildingSet(page)

  await expectInHistory(page, 'Replaced the Custom Building Set')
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
  await getWayBack(page).click()
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })
  const buildingSet = page.getByRole('region', {
    name: 'Custom Building Set',
    exact: true
  })
  const originals = page.getByRole('list', {name: 'Merged from', exact: true})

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
  await originals.getByRole('link', {name: teapot, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: teapot, exact: true})
  ).toBeVisible()
  await expect(buildingSet).toHaveCount(0)
})
