import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {describe, expect, it} from 'vitest'
import {GraduationLinkComponent} from './graduation-link.component'

describe('GraduationLinkComponent', () => {
  it.each([
    ['https://example.com/', ''],
    ['https://example.com/kettle?tab=1#top', '/kettle?tab=1#top'],
    [`https://example.com/${'k'.repeat(1900)}`, `/${'k'.repeat(29)} …`]
  ])('shows what follows the host of %s, shortened', (link, shownPath) => {
    const fixture = TestBed.createComponent(GraduationLinkComponent)
    fixture.componentRef.setInput('link', link)

    expect(
      (
        fixture.componentInstance as unknown as {shownPath: Signal<string>}
      ).shownPath()
    ).toBe(shownPath)
  })
})
