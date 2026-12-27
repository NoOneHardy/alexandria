import {computed} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {GraduationLinkDraftsService} from './graduation-link-drafts.service'

const LINK = 'github.com/example/kettle'

describe('GraduationLinkDraftsService', () => {
  let drafts: GraduationLinkDraftsService

  beforeEach(() => {
    sessionStorage.clear()
    drafts = TestBed.inject(GraduationLinkDraftsService)
  })

  it('tells everything that shows the Idea what was typed, while it is typed', () => {
    const shown = computed(() => drafts.read('kettle'))
    expect(shown()).toBe('')

    drafts.keep('kettle', LINK)

    expect(shown()).toBe(LINK)
    expect(drafts.read('teapot')).toBe('')
  })

  it('keeps the link like every other draft, until it is empty or discarded', () => {
    const kept = TestBed.inject(DraftService)

    drafts.keep('kettle', LINK)
    expect(kept.read('kettle:graduation')).toBe(LINK)

    drafts.keep('kettle', '')
    expect(kept.read('kettle:graduation')).toBeNull()

    drafts.keep('kettle', LINK)
    drafts.discard('kettle')
    expect(kept.read('kettle:graduation')).toBeNull()
    expect(drafts.read('kettle')).toBe('')
  })
})
