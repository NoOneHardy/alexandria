import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateAssumptionNote} from './validate-assumption-note'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateAssumptionNote(path)
  })
}

describe('validateAssumptionNote', () => {
  it('accepts A week of tea logs showed it', () => {
    expect(validate('A week of tea logs showed it')).toEqual([])
  })

  it('accepts no text at all, since it is optional', () => {
    expect(validate('   ')).toEqual([])
  })

  it(`accepts ${String(ASSUMPTION_NOTE_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(ASSUMPTION_NOTE_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(ASSUMPTION_NOTE_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(ASSUMPTION_NOTE_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(ASSUMPTION_NOTE_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
