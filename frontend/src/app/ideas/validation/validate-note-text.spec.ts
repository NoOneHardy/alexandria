import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {describe, expect, it} from 'vitest'
import {listErrorMessages} from '../../shared/testing/list-error-messages'
import {validateNoteText} from './validate-note-text'

function validate(text: string): (string | undefined)[] {
  return listErrorMessages(text, (path) => {
    validateNoteText(path)
  })
}

describe('validateNoteText', () => {
  it('accepts Kettles in shared kitchens go cold', () => {
    expect(validate('Kettles in shared kitchens go cold')).toEqual([])
  })

  it('refuses text of only spaces', () => {
    expect(validate('   ')).toEqual([
      'Write a thought, some research or a critique.'
    ])
  })

  it(`accepts ${String(NOTE_TEXT_MAX_LENGTH)} characters with spaces around them`, () => {
    expect(validate(` ${'x'.repeat(NOTE_TEXT_MAX_LENGTH)} `)).toEqual([])
  })

  it(`refuses text over ${String(NOTE_TEXT_MAX_LENGTH)} characters`, () => {
    expect(validate('x'.repeat(NOTE_TEXT_MAX_LENGTH + 1))).toEqual([
      `Keep it to ${String(NOTE_TEXT_MAX_LENGTH)} characters or fewer.`
    ])
  })
})
