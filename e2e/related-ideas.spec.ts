import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getAddMore} from './get-add-more.ts'
import {getLinkTypeButton} from './get-link-type-button.ts'
import {getMessage} from './get-message.ts'
import {getOpenedIdea} from './get-opened-idea.ts'
import {getRelatedIdea} from './get-related-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {openCapture} from './open-capture.ts'
import {openRow} from './open-row.ts'
import {randomSuffix} from './random-suffix.ts'

// The tests share one collection, where up to three Ideas are related: the new
// Ideas here share only the suffix of their run with others.
const LINKS_ROUTE = '**/api/ideas/*/links'

test('a person reads a related Idea over the form and links it without losing text', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const newIdea = `Idea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await page.goto('/problems')
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: newIdea,
    coreStatement: `What it is ${run}`
  })

  const row = getRelatedIdea(form, kettle)
  await row.click()
  const opened = getOpenedIdea(page, kettle)
  await expect(
    opened.getByRole('heading', {name: kettle, exact: true})
  ).toBeFocused()
  await expect(
    opened.getByText(`${KETTLE_STATEMENT} ${run}`, {exact: true})
  ).toBeVisible()
  await expect(opened.getByRole('button', {pressed: true})).toHaveCount(0)
  await page.goBack()
  await expect(opened).toBeHidden()
  await expect(row).toBeFocused()
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue(newIdea)

  await row.press('Enter')
  await getLinkTypeButton(opened, 'Builds On').click()
  await expect(opened).toBeHidden()
  await expect(row.getByText('Builds On', {exact: true})).toBeVisible()
  await row.click()
  await opened
    .getByRole('button', {name: 'Remove the Link', exact: true})
    .click()
  await expect(row.getByText('Builds On', {exact: true})).toBeHidden()
  await row.click()
  await getLinkTypeButton(opened, 'Alternative To').click()
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/problems')
  await getMessage(page, `“${newIdea}” is captured as a Spark with 1 Link`)
    .getByRole('button', {name: 'Open the Idea', exact: true})
    .click()
  const links = await openRow(page, 'Links')
  await expect(
    links
      .getByRole('list', {name: 'Alternative To', exact: true})
      .getByRole('link', {name: kettle, exact: true})
  ).toBeVisible()
})

test('Back closes the related Idea first and then the form, also after a reload', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  const form = await openCapture(page)
  await form.getByLabel('Title', {exact: true}).fill(kettle)
  await getRelatedIdea(form, kettle).click()
  const opened = getOpenedIdea(page, kettle)
  await expect(opened).toBeVisible()
  const readAllowed = Promise.withResolvers<undefined>()
  await page.route(/\/api\/ideas(\/[^/]+)?$/, async (route) => {
    await readAllowed.promise
    await route.fallback()
  })
  await page.reload()
  await expect(
    page.getByRole('heading', {name: 'Loading the Idea', exact: true})
  ).toBeFocused()
  readAllowed.resolve(undefined)
  await expect(
    opened.getByRole('heading', {name: kettle, exact: true})
  ).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(opened).toBeHidden()
  await expect(form).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/ideas')
})

test('two quick presses in the related Idea leave the form open and the Link chosen', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  const form = await openCapture(page)
  const title = form.getByLabel('Title', {exact: true})
  await title.fill(`Idea ${run}`)
  const row = getRelatedIdea(form, kettle)
  const opened = getOpenedIdea(page, kettle)

  await row.click()
  await getLinkTypeButton(opened, 'Builds On').dblclick()
  await expect(opened).toBeHidden()
  await expect(row.getByText('Builds On', {exact: true})).toBeVisible()
  await row.click()
  await opened
    .getByRole('button', {name: 'Back to your Idea', exact: true})
    .dblclick()

  await expect(opened).toBeHidden()
  await expect(title).toHaveValue(`Idea ${run}`)
})

test('a merged Idea among the matches leads to the Idea it was merged into', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const lamp = `Bedtime lamp ${run}x`
  const merged = `Evening corner ${run}y`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, KETTLE_STATEMENT)
  await captureIdea(page, lamp, 'It dims when children should sleep')
  await mergeIdeas(page, {
    titles: [kettle, lamp],
    merged,
    coreStatement: 'All that an evening needs'
  })
  const form = await openCapture(page)
  await form.getByLabel('Title', {exact: true}).fill(`Second ${kettle}`)

  const row = getRelatedIdea(form, merged)
  await expect(
    row.getByText(`“${kettle}” was merged into it`, {exact: true})
  ).toBeVisible()
  await expect(getRelatedIdea(form, kettle)).toHaveCount(0)
  await row.click()
  await expect(getOpenedIdea(page, merged)).toBeVisible()
})

test('a person links any Idea from the search, which says why others can’t be chosen', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const lamp = `Bedtime lamp ${run}`
  const merged = `Evening corner ${run}`
  const violin = `Violin stand ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, KETTLE_STATEMENT)
  await captureIdea(page, lamp, 'It dims when children should sleep')
  await captureIdea(page, violin, 'It folds into its case')
  await mergeIdeas(page, {
    titles: [kettle, lamp],
    merged,
    coreStatement: 'All that an evening needs'
  })
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: `Umbrella ${randomSuffix()}`,
    coreStatement: 'Dry shoulders for two'
  })
  await getAddMore(form).click()
  await form.getByRole('button', {name: 'Link an Idea', exact: true}).click()
  const search = form.getByRole('searchbox', {
    name: 'Which Idea is it linked to?',
    exact: true
  })
  await expect(search).toBeFocused()
  await search.fill(violin)
  await form
    .getByRole('button', {
      name: `${violin} It folds into its case`,
      exact: true
    })
    .click()
  await getLinkTypeButton(
    form.getByRole('group', {name: `Your new Idea and ${violin}`, exact: true}),
    'Conflicts With'
  ).click()
  const linkAnother = form.getByRole('button', {
    name: 'Link another Idea',
    exact: true
  })
  await expect(linkAnother).toBeFocused()

  await linkAnother.click()
  await search.fill(run)
  const linked = form.getByRole('button', {
    name: `${violin} Already linked`,
    exact: true
  })
  await expect(linked).toBeDisabled()
  await expect(
    form.getByRole('button', {
      name: `${kettle} Merged into “${merged}”`,
      exact: true
    })
  ).toBeDisabled()
  await linked.press('Enter')
  await expect(
    form.getByRole('group', {name: `Your new Idea and ${violin}`, exact: true})
  ).toHaveCount(0)
  await search.press('Escape')
  await expect(linkAnother).toBeFocused()

  await form
    .getByRole('button', {
      name: `Remove the Link: Conflicts With ${violin}`,
      exact: true
    })
    .click()
  await expect(
    form.getByRole('button', {name: 'Link an Idea', exact: true})
  ).toBeFocused()
})

test('"Capture another" offers the last two captured Ideas for linking', async ({
  page
}) => {
  const run = randomSuffix()
  const titles = [`Umbrella ${run}a`, `Violin ${run}b`, `Pencil ${run}c`]
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  for (const title of titles) {
    await fillCaptureForm(form, {title, coreStatement: `Thought ${title}`})
    await form.getByRole('button', {name: 'Capture', exact: true}).click()
    await getMessage(page, `“${title}” is captured as a Spark`)
      .getByRole('button', {name: 'Capture another', exact: true})
      .click()
    await expect(form.getByLabel('Title', {exact: true})).toHaveValue('')
  }

  const related = form.getByRole('region', {
    name: 'Related Ideas',
    exact: true
  })
  await expect(related.getByRole('listitem')).toHaveCount(2)
  await expect(related.getByRole('listitem').nth(0)).toContainText(
    `Pencil ${run}c`
  )
  await expect(related.getByRole('listitem').nth(1)).toContainText(
    `Violin ${run}b`
  )
  await expect(
    related.getByText('Captured just now', {exact: true})
  ).toHaveCount(2)
  await page.keyboard.press('Escape')
  await openCapture(page)
  await expect(related).toHaveCount(0)
})

test('a Link that fails is named and tried again on its own', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const newIdea = `Idea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: newIdea,
    coreStatement: `What it is ${run}`
  })
  await getRelatedIdea(form, kettle).click()
  await getLinkTypeButton(getOpenedIdea(page, kettle), 'Builds On').click()
  await page.route(LINKS_ROUTE, (route) => route.abort())
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  const notLinked = getMessage(
    page,
    `“${newIdea}” is captured, but not linked to “${kettle}”`
  )
  await expect(notLinked).toBeVisible()
  await page.unroute(LINKS_ROUTE)
  await notLinked
    .getByRole('button', {name: 'Try to link again', exact: true})
    .click()

  await getMessage(page, `“${newIdea}” is linked`)
    .getByRole('button', {name: 'Open the Idea', exact: true})
    .click()
  const links = await openRow(page, 'Links')
  await expect(
    links
      .getByRole('list', {name: 'Builds On', exact: true})
      .getByRole('link', {name: kettle, exact: true})
  ).toBeVisible()
})

test('an Idea captured over the page of the Idea it is linked to shows there', async ({
  page
}) => {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const newIdea = `Idea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: kettle, exact: true}).click()
  const links = await openRow(page, 'Links')
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: newIdea,
    coreStatement: `What it is ${run}`
  })
  await getRelatedIdea(form, kettle).click()
  await getLinkTypeButton(getOpenedIdea(page, kettle), 'Builds On').click()
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    links
      .getByRole('list', {name: 'Built On By', exact: true})
      .getByRole('link', {name: newIdea, exact: true})
  ).toBeVisible()
})

test('an Idea is captured although the others can’t be loaded', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await page.route('**/api/ideas', (route) =>
    route.request().method() === 'GET' ? route.abort() : route.fallback()
  )
  const form = await openCapture(page)
  await expect(
    form.getByText(
      'The other Ideas can’t be loaded, so similar ones are not shown. You can still capture.',
      {exact: true}
    )
  ).toBeVisible()
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    getMessage(page, `“${title}” is captured as a Spark`)
  ).toBeVisible()
})

test('on the phone the header leads to related Ideas that are out of sight', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `Idea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `What it is ${run}`)
  await page.setViewportSize({width: 390, height: 520})
  const form = await openCapture(page)
  await form.getByLabel('Title', {exact: true}).fill(title)

  const reveal = form.getByRole('button', {name: '1 related Idea', exact: true})
  await reveal.click()

  const row = getRelatedIdea(form, title)
  await expect(row).toBeFocused()
  await expect(row).toBeInViewport()
  await expect(reveal).toBeHidden()
})
