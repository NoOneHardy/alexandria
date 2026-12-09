import {randomBytes} from 'node:crypto'

// The e2e database keeps its data between runs, so text a test creates gets
// this suffix to stay the only match.
export function randomSuffix(): string {
  return randomBytes(4).toString('hex')
}
