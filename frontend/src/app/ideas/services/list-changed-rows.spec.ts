import {describe, expect, it} from 'vitest'
import {listChangedRows} from './list-changed-rows'

describe('listChangedRows', () => {
  it('names each changed row once', () => {
    expect([
      ...listChangedRows([
        {kind: 'question-added'},
        {kind: 'blocking-changed'},
        {kind: 'note'}
      ])
    ]).toEqual(['questions', 'notes'])
  })

  it('names none for a change that belongs to no row', () => {
    expect([
      ...listChangedRows([
        {kind: 'stage-changed'},
        {kind: 'core-statement-proposal-rejected'}
      ])
    ]).toEqual([])
  })
})
