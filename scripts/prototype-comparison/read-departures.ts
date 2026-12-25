import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import type {Departure} from './departure.ts'

const HEADING = '## Departures from the prototype'
const DESIGN_FOLDER = resolve(import.meta.dirname, '../../docs/design')

/**
 * Reads the table under "Departures from the prototype" in a record. Its
 * columns are Screen, Part, Measure, Prototype, App, Where and Why.
 */
export function readDepartures(design: string): Departure[] {
  const record = readFileSync(
    resolve(DESIGN_FOLDER, design, 'record.md'),
    'utf8'
  )
  const section = record.split(`\n${HEADING}\n`)[1]?.split('\n## ')[0] ?? ''
  const rows = section
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim())
    )
    // The first two are the names of the columns and the line below them.
    .slice(2)
  return rows.map((row) => {
    const [screen, part, measure, prototype, app, where, why] = row
    if (
      screen === undefined ||
      part === undefined ||
      measure === undefined ||
      prototype === undefined ||
      app === undefined ||
      where === undefined ||
      why === undefined ||
      why === ''
    ) {
      throw new Error(
        `A departure in docs/design/${design}/record.md needs Screen, Part, Measure, Prototype, App, Where and Why: ${row.join(' | ')}`
      )
    }
    return {screen, part, measure, prototype, app, where}
  })
}
