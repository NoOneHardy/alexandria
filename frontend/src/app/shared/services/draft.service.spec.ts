import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from './draft.service'

const ANSWER_KEY = 'kettle:question-1:answer'
const TITLE_KEY = 'kettle:title'

describe('DraftService', () => {
  let drafts: DraftService

  // A reload and a login after the session ended both build the app anew in
  // the same browser tab.
  function reloadPage(): void {
    TestBed.resetTestingModule()
    drafts = TestBed.inject(DraftService)
  }

  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    reloadPage()
  })

  it('has no draft for a form nobody typed in', () => {
    expect(drafts.read(ANSWER_KEY)).toBeNull()
  })

  it('keeps a draft for its form only', () => {
    drafts.keep(ANSWER_KEY, 'Because it boils')

    expect(drafts.read(ANSWER_KEY)).toBe('Because it boils')
    expect(drafts.read(TITLE_KEY)).toBeNull()
  })

  it('lists the forms that have a draft', () => {
    sessionStorage.setItem('another-entry', 'not a draft')
    drafts.keep(ANSWER_KEY, 'Because it boils')
    drafts.keep(TITLE_KEY, 'Kettle')
    drafts.discard(TITLE_KEY)

    expect(drafts.listKeys()).toEqual([ANSWER_KEY])
  })

  it('keeps the latest text of a draft', () => {
    drafts.keep(ANSWER_KEY, 'Because')
    drafts.keep(ANSWER_KEY, 'Because it boils')

    expect(drafts.read(ANSWER_KEY)).toBe('Because it boils')
  })

  it('keeps a draft when the page is loaded again', () => {
    drafts.keep(ANSWER_KEY, 'Because it boils')

    reloadPage()

    expect(drafts.read(ANSWER_KEY)).toBe('Because it boils')
  })

  it('keeps drafts for the browser tab, not for the browser', () => {
    drafts.keep(ANSWER_KEY, 'Because it boils')

    expect(localStorage.length).toBe(0)
  })

  it('removes one draft and leaves the others', () => {
    drafts.keep(ANSWER_KEY, 'Because it boils')
    drafts.keep(TITLE_KEY, 'Singing kettle')

    drafts.discard(ANSWER_KEY)

    expect(drafts.read(ANSWER_KEY)).toBeNull()
    expect(drafts.read(TITLE_KEY)).toBe('Singing kettle')
  })

  it('removes every draft, and nothing else the tab keeps', () => {
    sessionStorage.setItem('something-else', 'stays')
    drafts.keep(ANSWER_KEY, 'Because it boils')
    drafts.keep(TITLE_KEY, 'Singing kettle')

    drafts.discardAll()

    expect(drafts.read(ANSWER_KEY)).toBeNull()
    expect(drafts.read(TITLE_KEY)).toBeNull()
    expect(sessionStorage.getItem('something-else')).toBe('stays')
  })

  describe('the form whose save an ended session interrupted', () => {
    it('is none until a save was interrupted', () => {
      expect(drafts.readInterruptedForm()).toBeNull()
    })

    it('is remembered when the page is loaded again', () => {
      drafts.keepInterruptedForm(ANSWER_KEY)

      reloadPage()

      expect(drafts.readInterruptedForm()).toBe(ANSWER_KEY)
    })

    it('is forgotten once it stands open again', () => {
      drafts.keepInterruptedForm(ANSWER_KEY)

      drafts.forgetInterruptedForm()

      expect(drafts.readInterruptedForm()).toBeNull()
    })

    it('is forgotten with the drafts', () => {
      drafts.keepInterruptedForm(ANSWER_KEY)

      drafts.discardAll()

      expect(drafts.readInterruptedForm()).toBeNull()
    })
  })
})
