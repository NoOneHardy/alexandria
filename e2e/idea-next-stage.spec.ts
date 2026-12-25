import {expect, test, type Page} from '@playwright/test'
import {buildKettle} from './build-kettle.ts'
import {chooseScale} from './choose-scale.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getMessage} from './get-message.ts'
import {getStage} from './get-stage.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'

// The smallest phone the top of an Idea's page has to fit on.
const PHONE = {width: 360, height: 640}
const NARROWEST_PHONE = {width: 320, height: 640}

// The Building as it stands now: its drawing sits in the element that grows.
async function readGrowth(
  page: Page,
  building: string
): Promise<{name: string; duration: string}> {
  return getStage(page)
    .getByRole('img', {name: building, exact: true})
    .evaluate((drawing) => {
      const {animationName, animationDuration} = getComputedStyle(
        drawing.closest('alx-building')?.parentElement ?? drawing
      )
      return {name: animationName, duration: animationDuration}
    })
}

for (const viewport of [null, PHONE]) {
  test(`an opened Idea shows what it is and what it needs next without scrolling${viewport === null ? '' : ', on the phone too'}`, async ({
    page
  }) => {
    const kettle = buildKettle(randomSuffix())
    await logInAndCaptureExploredIdea(page, kettle)
    if (viewport !== null) await page.setViewportSize(viewport)
    await page.reload()

    const stage = getStage(page)
    for (const part of [
      page.getByRole('heading', {level: 1, name: kettle.title, exact: true}),
      page.getByText(kettle.idea, {exact: true}),
      stage.getByRole('img', {name: 'Software, Explored', exact: true}),
      stage.getByText('Current stage: Explored', {exact: true}),
      stage.getByText('Construction Site', {exact: true}),
      stage.getByText('Next stage: Shaped', {exact: true}),
      stage.getByText('hut or supermarket', {exact: true}),
      stage.getByText('A Problem is linked', {exact: true}),
      stage.getByRole('button', {name: 'Choose the Scale', exact: true})
    ]) {
      await expect(part).toBeInViewport({ratio: 1})
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })
}

test('nothing on an Idea’s page scrolls sideways on the narrowest phone, also with the message shown', async ({
  page
}) => {
  await logInAndCaptureExploredIdea(page, buildKettle(randomSuffix()))
  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)

  await chooseScale(page, 'Small')
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await expect(
    getMessage(page, 'Moved to Shaped').getByRole('button', {
      name: 'Undo',
      exact: true
    })
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('a person moves an Idea on, sees its Building grow and takes the move back with Undo', async ({
  page
}) => {
  await logInAndCaptureExploredIdea(page, buildKettle(randomSuffix()))
  await chooseScale(page, 'Small')
  await page.reload()
  expect(await readGrowth(page, 'Software, Explored')).toEqual({
    name: 'none',
    duration: '0s'
  })

  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()

  const stage = getStage(page)
  await expect(
    stage.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  await expect(stage.getByText('hut', {exact: true})).toBeVisible()
  const growth = await readGrowth(page, 'Software, Shaped')
  expect(growth.name).toMatch(/grow$/)
  expect(growth.duration).toBe('0.5s')
  const message = getMessage(page, 'Moved to Shaped')
  await expect(message).toBeVisible()

  await message.getByRole('button', {name: 'Undo', exact: true}).click()

  await expect(
    stage.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('status').getByText('Undone', {exact: true})
  ).toBeVisible()
  await page
    .getByRole('status')
    .getByRole('button', {name: 'Dismiss', exact: true})
    .click()
  await expect(
    page.getByRole('status').getByText('Undone', {exact: true})
  ).toBeHidden()
})

test('the Building does not grow for a person who prefers reduced motion', async ({
  page
}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await logInAndCaptureExploredIdea(page, buildKettle(randomSuffix()))
  await chooseScale(page, 'Small')

  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()

  await expect(
    getStage(page).getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  expect((await readGrowth(page, 'Software, Shaped')).duration).toBe('0s')
})

test('the message with Undo closes when the Idea is left', async ({page}) => {
  await logInAndCaptureExploredIdea(page, buildKettle(randomSuffix()))
  await chooseScale(page, 'Small')
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  const undo = page
    .getByRole('status')
    .getByRole('button', {name: 'Undo', exact: true})
  await expect(undo).toBeVisible()

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()

  await expect(
    page.getByRole('heading', {level: 1, name: 'Ideas', exact: true})
  ).toBeVisible()
  await expect(undo).toBeHidden()
})

test('the message never lies on the button for the next stage', async ({
  page
}) => {
  // So low that the button for the next stage ends up at the bottom edge,
  // where the message appears.
  await page.setViewportSize({width: 1280, height: 560})
  await logInAndCaptureExploredIdea(page, buildKettle(randomSuffix()))
  await chooseScale(page, 'Small')
  await page
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill(KETTLE_FIRST_STEP)
  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })

  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()

  const moveOn = page.getByRole('button', {name: 'Move to Ready', exact: true})
  const moved = getMessage(page, 'Moved to Shaped').getByText(
    'Moved to Shaped',
    {exact: true}
  )
  await expect(moved).toBeVisible()
  await expect(moveOn).toBeInViewport({ratio: 1})
  await expect
    .poll(async () => {
      const button = await moveOn.boundingBox()
      const message = await moved.boundingBox()
      return (
        button !== null &&
        message !== null &&
        button.y + button.height <= message.y
      )
    })
    .toBe(true)
})

test('an Idea that is loading shows placeholders, one that is gone says so and leads back', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await openNewIdea(page, run)
  const answerAllowed = Promise.withResolvers<undefined>()
  await page.route('**/api/ideas/*', async (route) => {
    await answerAllowed.promise
    await route.continue()
  })

  await page.reload()
  await expect(
    page.getByRole('status').getByText('Loading', {exact: true})
  ).toBeAttached()
  answerAllowed.resolve(undefined)
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await page.unroute('**/api/ideas/*')

  await page.goto('/ideas/no-such-idea')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'This Idea is gone',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText('It may have been deleted.', {exact: true})
  ).toBeVisible()
  await page.getByRole('link', {name: 'Back to the Ideas', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: 'Ideas', exact: true})
  ).toBeVisible()
})

test('an Idea that could not be loaded says so and loads on "Try again"', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await openNewIdea(page, run)
  await page.route('**/api/ideas/*', (route) => route.abort())

  await page.reload()
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'This Idea could not be loaded',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText('Alexandria can’t be reached right now. Nothing is lost.', {
      exact: true
    })
  ).toBeVisible()
  await page.unroute('**/api/ideas/*')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
})
