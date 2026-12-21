import {resolve} from 'node:path'
import {chromium, devices} from '@playwright/test'
import {e2eOrigin} from '../e2e/e2e-origin.ts'
import {KETTLE_PROBLEM_TITLE} from '../e2e/kettle-problem-title.ts'
import {KETTLE_STATEMENT} from '../e2e/kettle-statement.ts'
import {KETTLE_TITLE} from '../e2e/kettle-title.ts'
import {KETTLE_PROPOSAL_REASON} from '../e2e/kettle-proposal-reason.ts'
import {KETTLE_PROPOSED_STATEMENT} from '../e2e/kettle-proposed-statement.ts'
import {logInAndCaptureRichIdea} from '../e2e/log-in-and-capture-rich-idea.ts'
import {proposeCoreStatement} from '../e2e/propose-core-statement.ts'
import {startFreshStack} from './start-fresh-stack.ts'

const [directory] = process.argv.slice(2)
if (directory === undefined) {
  process.stderr.write(
    'Usage: pnpm screenshots <directory>, such as /tmp/scratchpad/before\n'
  )
  process.exit(1)
}

// A fresh database holds the same content in every run, so two sets of
// pictures differ only where the screens do. Times are hidden for the same reason.
await startFreshStack()

const browser = await chromium.launch()
const page = await browser.newPage({
  ...devices['Desktop Chrome'],
  baseURL: e2eOrigin,
  reducedMotion: 'reduce'
})

// The app reads the color scheme when it loads, so each mode loads the page anew.
const save = async (screen: string, path: string): Promise<void> => {
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({colorScheme})
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await page.screenshot({
      path: resolve(directory, `${screen}-${colorScheme}.png`),
      fullPage: true,
      style: 'time { visibility: hidden }'
    })
  }
}

await save('login', '/login')

await logInAndCaptureRichIdea(page, {
  title: KETTLE_TITLE,
  idea: KETTLE_STATEMENT,
  problem: KETTLE_PROBLEM_TITLE
})
await proposeCoreStatement(page, {
  coreStatement: KETTLE_PROPOSED_STATEMENT,
  reason: KETTLE_PROPOSAL_REASON
})
await save('idea-detail', page.url())
await save('ideas', '/ideas')
await save('proposals', '/proposals')
await save('problems', '/problems')

await page
  .getByRole('list', {name: 'Problems', exact: true})
  .getByRole('link', {name: KETTLE_PROBLEM_TITLE, exact: true})
  .click()
await page.waitForURL('**/problems/*')
await save('problem-detail', page.url())
await save('village', '/village')

await browser.close()
process.stdout.write(`Saved the screenshots in ${resolve(directory)}\n`)
