import {resolve} from 'node:path'
import {chromium, devices} from '@playwright/test'
import {attachHandOffBrief} from '../e2e/attach-hand-off-brief.ts'
import {captureIdea} from '../e2e/capture-idea.ts'
import {e2eOrigin} from '../e2e/e2e-origin.ts'
import {getApproveMergeButton} from '../e2e/get-approve-merge-button.ts'
import {getListedMergeProposal} from '../e2e/get-listed-merge-proposal.ts'
import {KETTLE_HAND_OFF_BRIEF} from '../e2e/kettle-hand-off-brief.ts'
import {KETTLE_PROBLEM_TITLE} from '../e2e/kettle-problem-title.ts'
import {KETTLE_STATEMENT} from '../e2e/kettle-statement.ts'
import {KETTLE_TITLE} from '../e2e/kettle-title.ts'
import {KETTLE_PROPOSAL_REASON} from '../e2e/kettle-proposal-reason.ts'
import {KETTLE_PROPOSED_STATEMENT} from '../e2e/kettle-proposed-statement.ts'
import {logInAndCaptureGraduatedIdea} from '../e2e/log-in-and-capture-graduated-idea.ts'
import {logInAndCaptureRichIdea} from '../e2e/log-in-and-capture-rich-idea.ts'
import {logInAndProposeMerge} from '../e2e/log-in-and-propose-merge.ts'
import {openHistory} from '../e2e/open-history.ts'
import {proposeCoreStatement} from '../e2e/propose-core-statement.ts'
import {REWRITTEN_KETTLE_HAND_OFF_BRIEF} from '../e2e/rewritten-kettle-hand-off-brief.ts'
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
// `open` brings the screen into the state to save, such as an open tab.
const save = async (
  screen: string,
  path: string,
  open?: () => Promise<void>
): Promise<void> => {
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({colorScheme})
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await open?.()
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

// After the others, so the Idea and its Problem leave the screens above as they were.
await logInAndCaptureGraduatedIdea(page, {
  title: `${KETTLE_TITLE} graduated`,
  idea: `${KETTLE_STATEMENT} graduated`,
  problem: `${KETTLE_PROBLEM_TITLE} graduated`
})
await attachHandOffBrief(page, KETTLE_HAND_OFF_BRIEF)
await attachHandOffBrief(page, REWRITTEN_KETTLE_HAND_OFF_BRIEF)
await save('graduated-idea', page.url())
await save('history', page.url(), async () => {
  const history = await openHistory(page)
  await history.getByText('Replaced the Hand-off Brief', {exact: true}).click()
})
await save('graduated-idea-generated', page.url(), async () => {
  await page.getByRole('button', {name: 'Generated', exact: true}).click()
  await page
    .getByRole('heading', {name: 'Core Statement', exact: true})
    .waitFor()
})

const {merged} = await logInAndProposeMerge(page, 'to merge')
await save('proposals-with-merge', '/proposals')
await getListedMergeProposal(page, merged).click()
await page.waitForURL('**/ideas/merge-proposals/*')
const mergeProposalUrl = page.url()
await save('merge-proposal', mergeProposalUrl)
await page.goto('/ideas')
await captureIdea(page, merged, 'Another tea set')
await save('merge-proposal-title-taken', mergeProposalUrl, async () => {
  await getApproveMergeButton(page).click()
  await page.getByRole('textbox', {name: 'Title', exact: true}).waitFor()
})

await browser.close()
process.stdout.write(`Saved the screenshots in ${resolve(directory)}\n`)
