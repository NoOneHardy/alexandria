import {describeVariants} from './describe-variants.ts'
import type {FoundDifference} from './found-difference.ts'
import type {Variant} from './variant.ts'

// The columns of "Departures from the prototype" in a record, so that an
// approved row can be copied there and gets its reason in the last column.
const HEAD =
  '| Screen | Part | Measure | Prototype | App | Where | Why |\n| --- | --- | --- | --- | --- | --- | --- |'

const buildRows = (found: readonly FoundDifference[]): string[] => {
  const rows = new Map<string, {variants: Variant[]; note: string}>()
  for (const {difference, variant, outcome, issue} of found) {
    const {screen, part, measure, prototype, app} = difference
    const note =
      outcome === 'left to an issue' ? `left to #${String(issue)}` : ''
    const start = `| ${[screen, part, measure, prototype, app].join(' | ')}`
    const row = rows.get(start) ?? {variants: [], note}
    row.variants.push(variant)
    rows.set(start, row)
  }
  return [...rows].map(
    ([start, {variants, note}]) =>
      `${start} | ${describeVariants(variants)} | ${note} |`
  )
}

/** The counts are of rows; one row may stand for several variants. */
export function writeReport(found: readonly FoundDifference[]): {
  report: string
  undecided: number
  approved: number
  leftToIssues: number
} {
  const undecided = buildRows(
    found.filter(({outcome}) => outcome === 'undecided')
  )
  const approved = buildRows(
    found.filter(({outcome}) => outcome === 'approved')
  )
  const leftToIssues = buildRows(
    found.filter(({outcome}) => outcome === 'left to an issue')
  )
  const report = [
    ['Undecided', undecided] as const,
    ["Approved in a screen's record", approved] as const,
    ['Left to an open issue', leftToIssues] as const
  ]
    .map(
      ([heading, rows]) =>
        `## ${heading}\n\n${rows.length > 0 ? [HEAD, ...rows].join('\n') : 'None.'}\n`
    )
    .join('\n')
  return {
    report: `# Differences between the app and its prototypes\n\n${report}`,
    undecided: undecided.length,
    approved: approved.length,
    leftToIssues: leftToIssues.length
  }
}
