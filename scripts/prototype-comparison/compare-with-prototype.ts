import {existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium, type Page} from '@playwright/test'
import {e2eOrigin} from '../../e2e/e2e-origin.ts'
import {captureComparedContent} from './capture-compared-content.ts'
import {COMPARED_SCREENS} from './compared-screens.ts'
import type {ComparedScreen} from './compared-screen.ts'
import {isApproved} from './is-approved.ts'
import {listDifferences} from './list-differences.ts'
import {measureParts} from './measure-parts.ts'
import {readDepartures} from './read-departures.ts'
import {rejectClosedIssues} from './reject-closed-issues.ts'
import {saveSideBySide} from './save-side-by-side.ts'
import type {Variant} from './variant.ts'
import {VARIANTS} from './variants.ts'
import {writeReport} from './write-report.ts'
import type {FoundDifference} from './found-difference.ts'
import {startFreshStack} from '../start-fresh-stack.ts'
import {stopWith} from '../stop-with.ts'

const VIEWPORTS = {
  desktop: {width: 1280, height: 720},
  phone: {width: 390, height: 844}
}

const [directory = '', ...names] = process.argv.slice(2)
const known = COMPARED_SCREENS.map(({name}) => name)
if (known.length === 0) {
  stopWith(
    'There is no screen to compare. Add one as in docs/agents/prototype-comparison.md § Adding a screen or a state.'
  )
}
if (directory === '') {
  stopWith(
    `Usage: pnpm prototype:compare <directory> [screen …]\nScreens: ${known.join(', ')}`
  )
}
const unknown = names.filter((name) => !known.includes(name))
if (unknown.length > 0) {
  stopWith(
    `There is no screen ${unknown.join(', ')}. Screens: ${known.join(', ')}`
  )
}
const output = resolve(directory)
if (existsSync(output)) {
  stopWith(`${output} exists already. Choose a new directory.`)
}
const screens = COMPARED_SCREENS.filter(
  ({name}) => names.length === 0 || names.includes(name)
)
// Before the slow part, so that a mistake in a record shows at once.
const departuresByDesign = new Map(
  screens.map(({design}) => [design, readDepartures(design)])
)

rejectClosedIssues(screens)

await startFreshStack()
mkdirSync(output, {recursive: true})

const browser = await chromium.launch()
// Beside pages that draw in 3D, Chromium often fails to take a picture as large
// as both sides together, so those are taken in a browser of their own.
const pictureBrowser = await chromium.launch()
const setup = await browser.newContext({
  baseURL: e2eOrigin,
  viewport: VIEWPORTS.desktop,
  reducedMotion: 'reduce'
})
const content = await captureComparedContent(await setup.newPage())
const storageState = await setup.storageState()
await setup.close()

// Lets the page draw its new state. What is under the pointer looks different,
// so that goes to the corner.
const settle = async (
  page: Page,
  {keepsPointer = false}: ComparedScreen
): Promise<void> => {
  if (!keepsPointer) await page.mouse.move(0, 0)
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolveFrame) => {
      requestAnimationFrame(() => requestAnimationFrame(resolveFrame))
    })
  })
}

const compareVariant = async (
  screen: ComparedScreen,
  variant: Variant
): Promise<FoundDifference[]> => {
  const {size, mode} = variant
  const look = {
    viewport: VIEWPORTS[size],
    colorScheme: mode,
    reducedMotion: 'reduce'
  } as const
  const appContext = await browser.newContext({
    ...look,
    baseURL: e2eOrigin,
    storageState
  })
  const app = await appContext.newPage()
  await app.goto(screen.appAddress(content))
  await app.waitForLoadState('networkidle')
  await screen.prepareApp?.(app, size)
  await settle(app, screen)

  const prototypeContext = await browser.newContext(look)
  const prototype = await prototypeContext.newPage()
  const file = resolve(
    import.meta.dirname,
    `../../docs/design/${screen.design}/prototype.html`
  )
  await prototype.goto(`${pathToFileURL(file).href}${screen.prototypeAddress}`)
  // The bar that shows a state is no part of the design.
  await prototype.addStyleTag({content: '.proto { display: none }'})
  await screen.preparePrototype?.(prototype, size)
  await settle(prototype, screen)

  const inApp = await measureParts(app, 'app', screen.parts)
  const inPrototype = await measureParts(prototype, 'prototype', screen.parts)
  const departures = departuresByDesign.get(screen.design) ?? []
  const found = listDifferences(screen, size, inPrototype, inApp).map(
    (difference): FoundDifference => {
      if (isApproved(difference, variant, departures)) {
        return {difference, variant, outcome: 'approved'}
      }
      const part = screen.parts.find(({name}) => name === difference.part)
      return part?.leftToIssue === undefined
        ? {difference, variant, outcome: 'undecided'}
        : {
            difference,
            variant,
            outcome: 'left to an issue',
            issue: part.leftToIssue
          }
    }
  )

  const canvas = await pictureBrowser.newPage()
  await saveSideBySide(canvas, {
    prototype: await prototype.screenshot({fullPage: true}),
    app: await app.screenshot({fullPage: true}),
    width: VIEWPORTS[size].width,
    path: join(output, `${screen.name}-${size}-${mode}.png`)
  })
  await Promise.all([
    appContext.close(),
    prototypeContext.close(),
    canvas.close()
  ])
  const missing = screen.parts.filter(
    ({name, onlyOn}) =>
      (onlyOn === undefined || onlyOn === size) &&
      !inApp.has(name) &&
      !inPrototype.has(name)
  )
  if (missing.length > 0) {
    stopWith(
      `Neither the app nor the prototype shows these parts of "${screen.name}" on the ${size}: ${missing.map(({name}) => name).join(', ')}`
    )
  }
  return found
}

const found: FoundDifference[] = []
for (const screen of screens) {
  const results = await Promise.all(
    VARIANTS.map((variant) => compareVariant(screen, variant))
  )
  found.push(...results.flat())
}
await Promise.all([browser.close(), pictureBrowser.close()])

const {report, undecided, approved, leftToIssues} = writeReport(found)
const reportFile = join(output, 'differences.md')
writeFileSync(reportFile, report)
process.stdout.write(
  `${String(undecided)} undecided differences, ${String(approved)} approved, ${String(leftToIssues)} left to an open issue: see ${reportFile}. The pictures are beside it.\n`
)
