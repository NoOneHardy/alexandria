import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {form} from '@angular/forms/signals'
import {describe, expect, it} from 'vitest'
import type {MergeIdeasDraft} from '../models/merge-ideas-draft'
import {requireOriginals} from './require-originals'

describe('requireOriginals', () => {
  it('asks for a second Idea until two are selected', () => {
    const count = signal(1)
    const draft = TestBed.runInInjectionContext(() =>
      form(
        signal<MergeIdeasDraft>({title: '', coreStatement: '', ideaType: null}),
        (path) => {
          requireOriginals(path, count)
        }
      )
    )

    expect(draft().errors()).toMatchObject([
      {message: 'Select at least two Ideas to merge.'}
    ])
    count.set(2)
    expect(draft().errors()).toEqual([])
  })
})
