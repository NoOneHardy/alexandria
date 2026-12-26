import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {LongTextComponent} from './long-text.component'

interface LongText {
  isLong: Signal<boolean>
  shownText: Signal<string>
  shownWhole: WritableSignal<boolean>
}

const WORD = 'kettle '

describe('LongTextComponent', () => {
  let fixture: ComponentFixture<LongTextComponent>
  let longText: LongText

  beforeEach(() => {
    fixture = TestBed.createComponent(LongTextComponent)
    longText = fixture.componentInstance as unknown as LongText
  })

  function show(text: string): void {
    fixture.componentRef.setInput('text', text)
  }

  it('shows a short text whole and offers nothing', () => {
    show('It boils water.')

    expect(longText.shownText()).toBe('It boils water.')
    expect(longText.isLong()).toBe(false)
  })

  it('shows a text only a little over the length whole', () => {
    const text = WORD.repeat(46).trim()
    show(text)

    expect(text.length).toBeGreaterThan(260)
    expect(longText.shownText()).toBe(text)
    expect(longText.isLong()).toBe(false)
  })

  it('shortens a very long text at the end of a word', () => {
    show(WORD.repeat(100).trim())

    expect(longText.isLong()).toBe(true)
    expect(longText.shownText()).toBe(`${WORD.repeat(37).trim()} …`)
  })

  it('shortens to the length it is given', () => {
    fixture.componentRef.setInput('shortenedLength', 20)
    show('k'.repeat(26))

    expect(longText.shownText()).toBe(`${'k'.repeat(20)} …`)

    show('k'.repeat(25))

    expect(longText.isLong()).toBe(false)
  })

  it('shortens a very long text without spaces at the length', () => {
    show('k'.repeat(1000))

    expect(longText.shownText()).toBe(`${'k'.repeat(260)} …`)
  })

  it('shows a very long text whole once that is asked for', () => {
    const text = WORD.repeat(100).trim()
    show(text)

    longText.shownWhole.set(true)

    expect(longText.shownText()).toBe(text)
    expect(longText.isLong()).toBe(true)
  })
})
