import {execFileSync} from 'node:child_process'
import {stopWith} from '../stop-with.ts'
import type {ComparedScreen} from './compared-screen.ts'

/** What a part is left to must still be open, or its differences would be lost. */
export function rejectClosedIssues(screens: readonly ComparedScreen[]): void {
  const issues = new Set(
    screens.flatMap(({parts}) =>
      parts.flatMap(({leftToIssue}) => leftToIssue ?? [])
    )
  )
  const closed = [...issues].filter(
    (issue) =>
      execFileSync(
        'gh',
        ['issue', 'view', String(issue), '--json', 'state', '--jq', '.state'],
        {encoding: 'utf8'}
      ).trim() !== 'OPEN'
  )
  if (closed.length > 0) {
    stopWith(
      `These issues are closed, so take their \`leftToIssue\` off the parts: ${closed.map((issue) => `#${String(issue)}`).join(', ')}`
    )
  }
}
